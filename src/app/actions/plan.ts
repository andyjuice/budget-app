"use server";

/**
 * Persist income snapshots, goals, and draft plan versions for the review wizard.
 */
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function upsertIncomeSnapshot(
  householdId: string,
  data: {
    annualPretaxDollars: number;
    stateCode: string;
    filingStatus: string;
    monthlyPayrollDeductionsDollars: number;
    overrideMonthlyTakehomeDollars: number | null;
  },
) {
  const supabase = await createClient();
  const { error } = await supabase.from("income_snapshots").insert({
    household_id: householdId,
    label: "Review",
    tax_year: new Date().getFullYear(),
    state_code: data.stateCode,
    filing_status: data.filingStatus,
    annual_pretax_wages_cents: Math.round(data.annualPretaxDollars * 100),
    monthly_payroll_deductions_cents: Math.round(
      data.monthlyPayrollDeductionsDollars * 100,
    ),
    override_monthly_takehome_cents:
      data.overrideMonthlyTakehomeDollars != null
        ? Math.round(data.overrideMonthlyTakehomeDollars * 100)
        : null,
  });
  if (error) throw error;
  revalidatePath("/dashboard");
  revalidatePath("/review");
}

export async function upsertGoal(
  householdId: string,
  goal: {
    title: string;
    monthlyRequiredDollars: number;
    targetDollars: number | null;
    savedDollars: number;
  },
) {
  const supabase = await createClient();
  const { error } = await supabase.from("goals").insert({
    household_id: householdId,
    title: goal.title,
    goal_type: "savings",
    status: "active",
    monthly_required_cents: Math.round(goal.monthlyRequiredDollars * 100),
    target_amount_cents: goal.targetDollars != null ? Math.round(goal.targetDollars * 100) : null,
    saved_balance_cents: Math.round(goal.savedDollars * 100),
  });
  if (error) throw error;
  revalidatePath("/goals");
  revalidatePath("/dashboard");
}

export async function cancelGoal(goalId: string, householdId: string, reason?: string) {
  const supabase = await createClient();
  const { data: g } = await supabase
    .from("goals")
    .select("monthly_required_cents")
    .eq("id", goalId)
    .single();
  const { error } = await supabase
    .from("goals")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      cancel_reason: reason ?? null,
      freed_monthly_cents: g?.monthly_required_cents ?? 0,
    })
    .eq("id", goalId)
    .eq("household_id", householdId);
  if (error) throw error;
  revalidatePath("/goals");
  revalidatePath("/dashboard");
}
