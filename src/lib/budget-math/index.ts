/**
 * Pure budgeting calculations: loans, savings goals, runway, take-home helpers.
 * Intended for unit tests and server-side reuse; no React or DB imports.
 */

export type AllocationMode = "fixed" | "percent_post_tax" | "percent_pre_tax";

/** Standard amortizing loan: monthly payment for principal P, monthly rate r, n months. */
export function loanMonthlyPayment(
  principalCents: bigint,
  annualAprPercent: number,
  termMonths: number,
): bigint {
  if (termMonths <= 0) return 0n;
  const P = Number(principalCents);
  const r = annualAprPercent / 100 / 12;
  if (r === 0) return BigInt(Math.round(P / termMonths));
  const payment = (P * r) / (1 - Math.pow(1 + r, -termMonths));
  return BigInt(Math.round(payment));
}

/** Linear savings: monthly contribution to reach target in horizonMonths. */
export function linearSavingsMonthly(
  targetCents: bigint,
  alreadySavedCents: bigint,
  horizonMonths: number,
): bigint {
  if (horizonMonths <= 0) return 0n;
  const need = targetCents - alreadySavedCents;
  if (need <= 0n) return 0n;
  return need / BigInt(horizonMonths);
}

/** Future value of monthly contributions (end of period), nominal annual return. */
export function futureValueOfMonthlyContributions(
  monthlyCents: bigint,
  months: number,
  nominalAnnualReturnPercent: number,
): bigint {
  if (months <= 0) return 0n;
  const r = nominalAnnualReturnPercent / 100 / 12;
  const P = Number(monthlyCents);
  if (r === 0) return monthlyCents * BigInt(months);
  const fv = P * ((Math.pow(1 + r, months) - 1) / r);
  return BigInt(Math.round(fv));
}

/** Months of runway from liquid savings and net monthly burn (cents). */
export function runwayMonths(
  liquidSavingsCents: bigint,
  netMonthlyBurnCents: bigint,
): number {
  if (netMonthlyBurnCents <= 0n) return Infinity;
  return Number(liquidSavingsCents) / Number(netMonthlyBurnCents);
}

/** Pace: expected saved if user saved `monthlyPlanned` each month since fundingStart. */
export function expectedSavedLinear(
  openingBalanceCents: bigint,
  monthlyPlannedCents: bigint,
  fundingStart: Date,
  asOf: Date,
  pausedIntervals: { start: Date; end: Date }[],
): bigint {
  let months = monthsBetweenExcludingPaused(fundingStart, asOf, pausedIntervals);
  if (months < 0) months = 0;
  return openingBalanceCents + monthlyPlannedCents * BigInt(months);
}

function monthsBetweenExcludingPaused(
  start: Date,
  end: Date,
  paused: { start: Date; end: Date }[],
): number {
  if (end <= start) return 0;
  let total = monthDiff(start, end);
  for (const p of paused) {
    const overlap = overlapMonths(start, end, p.start, p.end);
    total -= overlap;
  }
  return Math.max(0, total);
}

function monthDiff(a: Date, b: Date): number {
  const y = b.getFullYear() - a.getFullYear();
  const m = b.getMonth() - a.getMonth();
  return y * 12 + m;
}

function overlapMonths(
  rangeStart: Date,
  rangeEnd: Date,
  pStart: Date,
  pEnd: Date,
): number {
  const s = new Date(Math.max(rangeStart.getTime(), pStart.getTime()));
  const e = new Date(Math.min(rangeEnd.getTime(), pEnd.getTime()));
  if (e <= s) return 0;
  return monthDiff(s, e);
}

/** Convert category line to monthly cents given modes. */
export function deriveMonthlyCents(
  mode: AllocationMode,
  raw: number,
  monthlyPostTaxCents: bigint,
  annualPreTaxCents: bigint,
): bigint {
  switch (mode) {
    case "fixed":
      return BigInt(Math.round(raw * 100));
    case "percent_post_tax": {
      const p = raw / 100;
      return BigInt(Math.round(Number(monthlyPostTaxCents) * p));
    }
    case "percent_pre_tax": {
      const monthlyPre = Number(annualPreTaxCents) / 12;
      const p = raw / 100;
      return BigInt(Math.round(monthlyPre * p));
    }
  }
}

/** Freed cash when cancelling a goal (planned monthly no longer required). */
export function freedCashFromCancelledGoal(monthlyRequiredCents: bigint): bigint {
  return monthlyRequiredCents;
}
