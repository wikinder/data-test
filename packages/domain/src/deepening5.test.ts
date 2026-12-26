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

import { parseDate } from "./date";

describe("date deepening 5", () => {
  it("Easter computus", () => {
    const r = parseDate("2026-12-26");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.easterSunday).toBe("2026-04-05");
    expect(r.value.orthodoxEaster).toBe("2026-04-12");
    expect(r.value.nthWeekdayOfMonth).toBe("4th Saturday of December");
    expect(r.value.isLastWeekdayOfMonth).toBe(true);
    expect(r.value.julianCalendarDate).toBe("2026-12-13");
    expect(r.value.gregorianJulianDifference).toBe(13);
  });
  it("serials", () => {
    const r = parseDate("1970-01-01");
    expect(r.ok && r.value.unixTimestampMidnightUtc).toBe(0);
    expect(r.ok && r.value.excelSerial).toBe(25569);
    const gps = parseDate("1980-01-06");
    expect(gps.ok && gps.value.gpsWeek).toBe(0);
    expect(gps.ok && gps.value.gpsDayOfWeek).toBe(0);
    const old = parseDate("1899-12-31");
    expect(old.ok && old.value.excelSerial).toBeNull();
    const mar = parseDate("1900-03-01");
    expect(mar.ok && mar.value.excelSerial).toBe(61);
  });
});

import { parseColor } from "./color";

describe("color deepening 5", () => {
  it("yiq / ycbcr / scales / websafe", () => {
    const r = parseColor("#ff0000");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.yiq.y).toBeCloseTo(76.245);
    expect(r.value.ycbcr.cb).toBeCloseTo(84.97232);
    expect(r.value.ycbcr.cr).toBeCloseTo(255.5);
    expect(r.value.tints[1]).toBe("#ff8080");
    expect(r.value.shades[1]).toBe("#800000");
    expect(r.value.websafe).toEqual({ hex: "#ff0000", exact: true });
    expect(r.value.rgbPercent[0]).toBe(100);
    const c = parseColor("#123456");
    expect(c.ok && c.value.websafe).toEqual({ hex: "#003366", exact: false });
  });
});
