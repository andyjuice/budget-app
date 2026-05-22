"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { upsertIncomeSnapshot, upsertGoal } from "@/app/actions/plan";
import {
  estimateMonthlyPostTaxCents,
  type FilingStatus,
} from "@/lib/tax-data/estimate-takehome";
import { toast } from "sonner";

type ReviewStep = "income" | "goals";

export function ReviewWizard({
  householdId,
  initialIncome,
}: {
  householdId: string;
  initialIncome?: {
    annualPretaxDollars: number;
    stateCode: string;
    filingStatus: string;
    monthlyPayrollDeductionsDollars: number;
    overrideMonthlyTakehomeDollars: number | null;
  };
}) {
  const [step, setStep] = useState<ReviewStep>("income");
  const [loading, setLoading] = useState(false);

  const [annual, setAnnual] = useState(initialIncome?.annualPretaxDollars ?? 120000);
  const [stateCode, setStateCode] = useState(initialIncome?.stateCode ?? "CA");
  const [filing, setFiling] = useState(initialIncome?.filingStatus ?? "married_joint");
  const [ded, setDed] = useState(initialIncome?.monthlyPayrollDeductionsDollars ?? 800);
  const [override, setOverride] = useState<string>(
    initialIncome?.overrideMonthlyTakehomeDollars != null
      ? String(initialIncome.overrideMonthlyTakehomeDollars)
      : "",
  );

  const [goalTitle, setGoalTitle] = useState("Emergency fund");
  const [goalMonthly, setGoalMonthly] = useState(500);
  const [goalTarget, setGoalTarget] = useState(15000);
  const [goalSaved, setGoalSaved] = useState(2000);

  const est = estimateMonthlyPostTaxCents({
    annualPretaxWagesCents: BigInt(Math.round(annual * 100)),
    stateCode,
    filingStatus: filing as FilingStatus,
    monthlyPayrollDeductionsCents: BigInt(Math.round(ded * 100)),
    overrideMonthlyTakehomeCents: override
      ? BigInt(Math.round(parseFloat(override) * 100))
      : null,
  });

  async function saveIncome(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await upsertIncomeSnapshot(householdId, {
        annualPretaxDollars: annual,
        stateCode,
        filingStatus: filing,
        monthlyPayrollDeductionsDollars: ded,
        overrideMonthlyTakehomeDollars: override
          ? parseFloat(override)
          : null,
      });
      toast.success("Income snapshot saved");
      setStep("goals");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
    setLoading(false);
  }

  async function saveGoal(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await upsertGoal(householdId, {
        title: goalTitle,
        monthlyRequiredDollars: goalMonthly,
        targetDollars: goalTarget,
        savedDollars: goalSaved,
      });
      toast.success("Goal added");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Life event / annual review</h1>
        <p className="text-sm text-muted-foreground">
          Walk through income and goals; allocation and layer fit-checks can extend this flow.
        </p>
      </div>

      <Tabs value={step} onValueChange={(v) => setStep(v as ReviewStep)}>
        <TabsList>
          <TabsTrigger value="income">Income</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
        </TabsList>

        <TabsContent value="income">
          <Card>
            <CardHeader>
              <CardTitle>Income snapshot</CardTitle>
              <CardDescription>
                Payroll premiums and 401k/HSA belong here as monthly deductions. Override take-home
                to match your paystub.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveIncome} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Annual pre-tax wages ($)</Label>
                    <Input
                      type="number"
                      value={annual}
                      onChange={(e) => setAnnual(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>State</Label>
                    <Input
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                      maxLength={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Filing status</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={filing}
                      onChange={(e) => setFiling(e.target.value)}
                    >
                      <option value="single">Single</option>
                      <option value="married_joint">Married filing jointly</option>
                      <option value="married_separate">Married filing separately</option>
                      <option value="head_of_household">Head of household</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Monthly payroll deductions ($)</Label>
                    <Input
                      type="number"
                      value={ded}
                      onChange={(e) => setDed(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Override monthly take-home ($) — optional</Label>
                    <Input
                      type="number"
                      value={override}
                      onChange={(e) => setOverride(e.target.value)}
                      placeholder="Leave blank to estimate"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{est.disclaimer}</p>
                <p className="text-sm">
                  Estimated monthly net:{" "}
                  <strong className="tabular-nums">
                    ${(Number(est.monthlyNetCents) / 100).toFixed(2)}
                  </strong>
                </p>
                <Button type="submit" disabled={loading}>
                  Save & continue
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals">
          <Card>
            <CardHeader>
              <CardTitle>Add a goal</CardTitle>
              <CardDescription>
                More goal templates and calculators ship in follow-up iterations.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveGoal} className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Monthly ($)</Label>
                    <Input
                      type="number"
                      value={goalMonthly}
                      onChange={(e) => setGoalMonthly(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Target ($)</Label>
                    <Input
                      type="number"
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Saved so far ($)</Label>
                    <Input
                      type="number"
                      value={goalSaved}
                      onChange={(e) => setGoalSaved(Number(e.target.value))}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={loading}>
                  Save goal
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
