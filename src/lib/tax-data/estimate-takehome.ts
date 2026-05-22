/**
 * Simplified US take-home estimate (educational only, not tax advice).
 * Uses flat effective approximations + FICA; refine with override from paystub.
 */

export type FilingStatus =
  | "single"
  | "married_joint"
  | "married_separate"
  | "head_of_household";

export interface TakeHomeInput {
  annualPretaxWagesCents: bigint;
  stateCode: string;
  filingStatus: FilingStatus;
  /** Monthly insurance/401k/HSA etc. withheld (cents) — subtracted after tax estimate. */
  monthlyPayrollDeductionsCents: bigint;
  /** If set, skip estimator and use this monthly net (cents). */
  overrideMonthlyTakehomeCents?: bigint | null;
}

/** Rough effective federal + state rates by state (v1 stub — replace with bracket tables). */
const STATE_EXTRA_EFFECTIVE: Record<string, number> = {
  CA: 0.06,
  NY: 0.065,
  TX: 0,
  FL: 0,
  WA: 0,
  default: 0.045,
};

function federalEffectiveRate(filing: FilingStatus, annualCents: bigint): number {
  const annual = Number(annualCents) / 100;
  // Very rough marginal blend for middle incomes — spec will replace with real brackets.
  if (annual < 50000) return 0.12;
  if (annual < 100000) return 0.18;
  if (annual < 200000) return 0.24;
  return 0.32;
}

export function estimateAnnualIncomeTaxFraction(
  filing: FilingStatus,
  annualPretaxCents: bigint,
  stateCode: string,
): number {
  const fed = federalEffectiveRate(filing, annualPretaxCents);
  const st =
    STATE_EXTRA_EFFECTIVE[stateCode] ?? STATE_EXTRA_EFFECTIVE.default;
  return Math.min(0.5, fed + st);
}

export function estimateMonthlyPostTaxCents(
  input: TakeHomeInput,
): {
  monthlyNetCents: bigint;
  disclaimer: string;
} {
  if (
    input.overrideMonthlyTakehomeCents != null &&
    input.overrideMonthlyTakehomeCents > 0n
  ) {
    return {
      monthlyNetCents: input.overrideMonthlyTakehomeCents,
      disclaimer: "Using your override take-home (paystub-aligned).",
    };
  }
  const annual = input.annualPretaxWagesCents;
  const taxFrac = estimateAnnualIncomeTaxFraction(
    input.filingStatus,
    annual,
    input.stateCode,
  );
  const afterTaxAnnual = Number(annual) * (1 - taxFrac);
  const fica = 0.0765; // employee share approximation on wages cap ignored in v1
  const afterFica = afterTaxAnnual * (1 - fica);
  const monthlyGross = afterFica / 12;
  const monthlyNet = monthlyGross - Number(input.monthlyPayrollDeductionsCents) / 100;
  return {
    monthlyNetCents: BigInt(Math.max(0, Math.round(monthlyNet * 100))),
    disclaimer:
      "Estimated from simplified rates + FICA; add override from your paystub for accuracy.",
  };
}
