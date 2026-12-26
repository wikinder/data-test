import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  civilFromDays,
  daysFromCivil,
  parseColor,
  parseDate,
  parseInteger,
  rgbToHex,
} from "./index";

describe("parseInteger", () => {
  it("normalizes and factorizes", () => {
    const result = parseInteger("00042");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.canonical).toBe("42");
    expect(result.value.isPrime).toBe(false);
    expect(result.value.previousPrime).toBe(41n);
    expect(result.value.nextPrime).toBe(43n);
    expect(result.value.primeFactors).toEqual([
      { prime: 2n, exponent: 1 },
      { prime: 3n, exponent: 1 },
      { prime: 7n, exponent: 1 },
    ]);
    expect(result.value.divisors).toEqual([1n, 2n, 3n, 6n, 7n, 14n, 21n, 42n]);
  });

  it("rejects non-canonical syntax", () => {
    for (const input of ["", "+1", " 1", "1.0", "1e3", "--1"]) {
      expect(parseInteger(input).ok).toBe(false);
    }
  });

  it("factors beyond the old trial-division limit", () => {
    const result = parseInteger("1000000000000000000000000000001");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.primality).toBe("composite");
    expect(result.value.primeFactors).not.toBeNull();
  });

  it("round-trips decimal integers", async () => {
    await fc.assert(
      fc.property(fc.bigInt({ min: -(10n ** 18n), max: 10n ** 18n }), (value) => {
        const result = parseInteger(value.toString());
        return (
          result.ok && result.value.value === value && result.value.canonical === value.toString()
        );
      }),
    );
  });
});

describe("parseDate", () => {
  it("computes timezone-independent calendar data", () => {
    const result = parseDate("1970-01-01");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.weekday).toBe("Thursday");
    expect(result.value.epochDays).toBe(0);
    expect(result.value.isoWeekYear).toBe(1970);
    expect(result.value.isoWeek).toBe(1);
  });

  it("rejects impossible dates", () => {
    for (const input of ["2023-02-29", "2024-13-01", "0000-01-01", "2024-1-01"]) {
      expect(parseDate(input).ok).toBe(false);
    }
    expect(parseDate("2024-02-29").ok).toBe(true);
  });

  it("round-trips civil dates through epoch days", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: -719162, max: 2932896 }), (epochDays) => {
        const civil = civilFromDays(epochDays);
        return daysFromCivil(civil.year, civil.month, civil.day) === epochDays;
      }),
    );
  });
});

describe("parseColor", () => {
  it("normalizes hex and computes contrast", () => {
    const result = parseColor("FF0000");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.canonical).toBe("#ff0000");
    expect(result.value.rgb).toEqual({ red: 255, green: 0, blue: 0 });
    expect(result.value.hsl).toEqual({ hue: 0, saturation: 1, lightness: 0.5 });
    expect(result.value.contrastWithWhite).toBeGreaterThan(3.99);
    expect(result.value.contrastWithWhite).toBeLessThan(4);
  });

  it("rejects short and malformed colors", () => {
    for (const input of ["#f00", "gggggg", "#ff00000", " ff0000"]) {
      expect(parseColor(input).ok).toBe(false);
    }
  });

  it("round-trips RGB channels", async () => {
    await fc.assert(
      fc.property(
        fc.record({
          red: fc.integer({ min: 0, max: 255 }),
          green: fc.integer({ min: 0, max: 255 }),
          blue: fc.integer({ min: 0, max: 255 }),
        }),
        (rgb) => {
          const result = parseColor(rgbToHex(rgb));
          return result.ok && JSON.stringify(result.value.rgb) === JSON.stringify(rgb);
        },
      ),
    );
  });
});

describe("extended domain data", () => {
  it("computes digit sum, digital root, and exact square roots", () => {
    const result = parseInteger("-144");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.digitSum).toBe(9);
    expect(result.value.digitalRoot).toBe(9);
    expect(result.value.isPerfectSquare).toBe(true);
    expect(result.value.squareRoot).toBe(12n);
    const zero = parseInteger("0");
    expect(zero.ok && zero.value.digitalRoot).toBe(0);
    expect(zero.ok && zero.value.squareRoot).toBe(0n);
  });

  it("square root is exact at any size", async () => {
    const { integerSquareRoot } = await import("./index");
    await fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 10n ** 60n }), (value) => {
        const root = integerSquareRoot(value);
        return root * root <= value && (root + 1n) * (root + 1n) > value;
      }),
    );
    expect(() => integerSquareRoot(-1n)).toThrow(RangeError);
  });

  it("factorization reconstructs the value within the exact limit", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 2, max: 1_000_000 }), (value) => {
        const result = parseInteger(String(value));
        if (!result.ok || result.value.primeFactors === null) return false;
        const product = result.value.primeFactors.reduce(
          (acc, { prime, exponent }) => acc * prime ** BigInt(exponent),
          1n,
        );
        return product === BigInt(value);
      }),
    );
  });

  it("computes quarter and remaining days", () => {
    const result = parseDate("2024-02-29");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.quarter).toBe(1);
    expect(result.value.daysRemainingInMonth).toBe(0);
    expect(result.value.daysRemainingInYear).toBe(366 - 60);
    expect(result.value.isWeekend).toBe(false);
    expect(result.value.weekOfMonth).toBe(5);
    expect(result.value.century).toBe(21);
    const iso53 = parseDate("2020-12-31");
    expect(iso53.ok && iso53.value.isoWeeksInYear).toBe(53);
    const iso52 = parseDate("2021-12-31");
    expect(iso52.ok && iso52.value.isoWeeksInYear).toBe(52);
    const last = parseDate("2023-12-31");
    expect(last.ok && last.value.quarter).toBe(4);
    expect(last.ok && last.value.daysRemainingInYear).toBe(0);
  });

  it("ISO week date is consistent with the weekday", async () => {
    await fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 9999 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 28 }),
        (year, month, day) => {
          const input = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const result = parseDate(input);
          if (!result.ok) return false;
          const expectedIsoWeekday =
            result.value.weekdayIndex === 0 ? 7 : result.value.weekdayIndex;
          return (
            result.value.isoWeekday === expectedIsoWeekday &&
            result.value.isoWeek >= 1 &&
            result.value.isoWeek <= 53 &&
            result.value.dayOfYear + result.value.daysRemainingInYear === result.value.daysInYear
          );
        },
      ),
    );
  });

  it("computes CMYK and luminance-preserving grayscale", () => {
    const red = parseColor("ff0000");
    expect(red.ok).toBe(true);
    if (!red.ok) return;
    expect(red.value.cmyk).toEqual({ cyan: 0, magenta: 1, yellow: 1, key: 0 });
    const black = parseColor("000000");
    expect(black.ok && black.value.cmyk).toEqual({ cyan: 0, magenta: 0, yellow: 0, key: 1 });
    expect(black.ok && black.value.grayscale).toBe("#000000");
    const white = parseColor("ffffff");
    expect(white.ok && white.value.grayscale).toBe("#ffffff");
    expect(white.ok && white.value.oklab.l).toBeCloseTo(1, 3);
    expect(black.ok && black.value.oklab.l).toBeCloseTo(0, 6);
    expect(red.value.hwb).toEqual({ hue: 0, whiteness: 0, blackness: 0 });
    expect(red.value.ansi256).toBe(196);
    expect(black.ok && black.value.ansi256).toBe(16);
    expect(white.ok && white.value.ansi256).toBe(231);
  });

  it("CMYK channels stay within 0..1", async () => {
    await fc.assert(
      fc.property(
        fc.record({
          red: fc.integer({ min: 0, max: 255 }),
          green: fc.integer({ min: 0, max: 255 }),
          blue: fc.integer({ min: 0, max: 255 }),
        }),
        (rgb) => {
          const result = parseColor(rgbToHex(rgb));
          if (!result.ok) return false;
          const { cyan, magenta, yellow, key } = result.value.cmyk;
          return [cyan, magenta, yellow, key].every((v) => v >= 0 && v <= 1);
        },
      ),
    );
  });
});
