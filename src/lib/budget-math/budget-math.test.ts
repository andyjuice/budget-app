import { describe, expect, it } from "vitest";
import {
  deriveMonthlyCents,
  freedCashFromCancelledGoal,
  linearSavingsMonthly,
  loanMonthlyPayment,
  runwayMonths,
} from "./index";

describe("loanMonthlyPayment", () => {
  it("computes fixed-rate payment", () => {
    const p = loanMonthlyPayment(240_000_00n, 6, 360);
    expect(p > 0n).toBe(true);
  });
});

describe("linearSavingsMonthly", () => {
  it("distributes remainder", () => {
    expect(linearSavingsMonthly(60_000_00n, 10_000_00n, 50)).toBe(1000_00n);
  });
});

describe("runwayMonths", () => {
  it("divides savings by burn", () => {
    expect(runwayMonths(30_000_00n, 5_000_00n)).toBe(6);
  });
});

describe("deriveMonthlyCents", () => {
  it("handles percent post-tax", () => {
    const m = deriveMonthlyCents(
      "percent_post_tax",
      10,
      10_000_00n,
      120_000_00n,
    );
    expect(m).toBe(1000_00n);
  });
});

describe("freedCashFromCancelledGoal", () => {
  it("returns monthly requirement", () => {
    expect(freedCashFromCancelledGoal(500_00n)).toBe(500_00n);
  });
});
