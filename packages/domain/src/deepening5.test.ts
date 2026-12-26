import { describe, expect, it } from "vitest";
import { parseInteger, sqrtContinuedFractionOf, zeckendorfOf } from "./integer";

describe("integer deepening 5", () => {
  it("Zeckendorf representation", () => {
    expect(zeckendorfOf(100n)).toEqual({
      summands: [89n, 8n, 3n],
      fibbinary: "1000010100",
    });
    expect(zeckendorfOf(1n)).toEqual({ summands: [1n], fibbinary: "1" });
    expect(zeckendorfOf(0n)).toBeNull();
  });
  it("continued fraction of sqrt(n)", () => {
    expect(sqrtContinuedFractionOf(2n)).toEqual({ a0: 1n, period: [2n] });
    expect(sqrtContinuedFractionOf(13n)).toEqual({ a0: 3n, period: [1n, 1n, 1n, 1n, 6n] });
    expect(sqrtContinuedFractionOf(16n)).toBeNull();
    expect(sqrtContinuedFractionOf(-2n)).toBeNull();
  });
  it("prime factor aggregates", () => {
    const r = parseInteger("360");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.primeFactorSum).toBe(2n + 2n + 2n + 3n + 3n + 5n);
    expect(r.value.distinctPrimeFactors).toBe(3);
    expect(r.value.totalPrimeFactors).toBe(6);
    expect(r.value.liouville).toBe(1);
    expect(r.value.radical).toBe(30n);
    const p = parseInteger("97");
    expect(p.ok && p.value.liouville).toBe(-1);
  });
});
