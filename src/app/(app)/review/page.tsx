import { createClient } from "@/lib/supabase/server";
import { ReviewWizard } from "./review-wizard";

/**
 * Multi-step review: income → goals (categories/allocation can extend wizard_state JSON).
 */
export default async function ReviewPage() {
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
  if (!householdId) {
    return (
      <p className="text-muted-foreground">
        Create a household first under <a href="/household" className="text-primary underline">Household</a>.
      </p>
    );
  }

  const { data: snap } = await supabase
    .from("income_snapshots")
    .select("*")
    .eq("household_id", householdId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <ReviewWizard
      householdId={householdId}
      initialIncome={
        snap
          ? {
              annualPretaxDollars: Number(snap.annual_pretax_wages_cents) / 100,
              stateCode: snap.state_code,
              filingStatus: snap.filing_status,
              monthlyPayrollDeductionsDollars:
                Number(snap.monthly_payroll_deductions_cents) / 100,
              overrideMonthlyTakehomeDollars: snap.override_monthly_takehome_cents
                ? Number(snap.override_monthly_takehome_cents) / 100
                : null,
            }
          : undefined
      }
    />
  );
}
