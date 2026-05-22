import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  estimateMonthlyPostTaxCents,
  type FilingStatus,
} from "@/lib/tax-data/estimate-takehome";
import { runwayMonths } from "@/lib/budget-math";
import { PreservationForm } from "./preservation-form";
import { PreservationEnter } from "./preservation-enter";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: memberships } = await supabase
    .from("household_memberships")
    .select("household_id")
    .eq("user_id", user!.id)
    .limit(1);

  const householdId = memberships?.[0]?.household_id;

  const { data: household } = householdId
    ? await supabase
        .from("households")
        .select("name, preservation_mode, runway_liquid_savings_cents")
        .eq("id", householdId)
        .single()
    : { data: null };

  const { data: goals } = householdId
    ? await supabase
        .from("goals")
        .select("id, title, status, monthly_required_cents, target_amount_cents, saved_balance_cents")
        .eq("household_id", householdId)
        .eq("status", "active")
        .limit(5)
    : { data: [] };

  const { data: snap } = householdId
    ? await supabase
        .from("income_snapshots")
        .select("*")
        .eq("household_id", householdId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  let monthlyNet = 0n;
  if (snap) {
    const { monthlyNetCents } = estimateMonthlyPostTaxCents({
      annualPretaxWagesCents: BigInt(snap.annual_pretax_wages_cents ?? 0),
      stateCode: snap.state_code ?? "CA",
      filingStatus: (snap.filing_status ?? "single") as FilingStatus,
      monthlyPayrollDeductionsCents: BigInt(snap.monthly_payroll_deductions_cents ?? 0),
      overrideMonthlyTakehomeCents: snap.override_monthly_takehome_cents
        ? BigInt(snap.override_monthly_takehome_cents)
        : null,
    });
    monthlyNet = monthlyNetCents;
  }

  const totalGoalPull =
    goals?.reduce(
      (a, g) => a + BigInt(g.monthly_required_cents ?? 0),
      0n,
    ) ?? 0n;

  const burn =
    monthlyNet > totalGoalPull ? monthlyNet - totalGoalPull : totalGoalPull - monthlyNet;
  const runway =
    household?.preservation_mode && household.runway_liquid_savings_cents != null
      ? runwayMonths(
          BigInt(household.runway_liquid_savings_cents),
          burn > 0n ? burn : 1n,
        )
      : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          {household?.name ?? "Your household"} — revisit when life changes, not daily.
        </p>
      </div>

      {!householdId && (
        <Alert>
          <AlertTitle>Welcome</AlertTitle>
          <AlertDescription className="flex flex-col gap-2 sm:flex-row sm:items-center">
            Create a household to start your first review.
            <Button asChild size="sm">
              <Link href="/household">Set up household</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {household?.preservation_mode &&
        runway != null &&
        Number.isFinite(runway) &&
        householdId && (
          <Card className="border-primary/30">
            <CardHeader>
              <CardTitle>Preservation mode</CardTitle>
              <CardDescription>
                Rough runway on your last saved plan (self-reported savings, estimated burn).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-3xl font-semibold tabular-nums">
                ~{runway.toFixed(1)} months
              </p>
              <PreservationForm
                householdId={householdId}
                initialSavingsCents={household.runway_liquid_savings_cents}
              />
            </CardContent>
          </Card>
        )}

      {householdId && household && !household.preservation_mode && (
        <PreservationEnter householdId={householdId} />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Next review</CardTitle>
            <CardDescription>Yearly or when life shifts — income, goals, allocation.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/review">Start or continue review</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Estimated monthly take-home</CardTitle>
            <CardDescription>From latest income snapshot (or override).</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              ${(Number(monthlyNet) / 100).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active goals</CardTitle>
          <CardDescription>Progress is plan-based between reviews.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {goals?.length ? (
            goals.map((g) => {
              const target = Number(g.target_amount_cents ?? 0);
              const saved = Number(g.saved_balance_cents ?? 0);
              const pct = target > 0 ? Math.min(100, (saved / target) * 100) : 0;
              return (
                <div key={g.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{g.title}</span>
                    <span className="tabular-nums text-muted-foreground">
                      ${(Number(g.monthly_required_cents) / 100).toFixed(0)}/mo
                    </span>
                  </div>
                  <Progress value={pct} />
                </div>
              );
            })
          ) : (
            <p className="text-sm text-muted-foreground">No active goals yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
