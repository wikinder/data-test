import { describe, expect, it } from "vitest";
import { parseInteger, romanNumeralOf, persistenceOf, nearestSquareOf } from "./integer";

describe("integer deepening 4", () => {
  it("roman numerals", () => {
    expect(romanNumeralOf(2026n)).toBe("MMXXVI");
    expect(romanNumeralOf(3999n)).toBe("MMMCMXCIX");
    expect(romanNumeralOf(4000n)).toBeNull();
    expect(romanNumeralOf(0n)).toBeNull();
  });
  it("persistence", () => {
    expect(persistenceOf(39n, true)).toBe(3);
    expect(persistenceOf(9875n, false)).toBe(3);
    expect(persistenceOf(7n, true)).toBe(0);
  });
  it("nearest square", () => {
    expect(nearestSquareOf(50n)).toEqual({ root: 7n, square: 49n, difference: 1n });
    expect(nearestSquareOf(56n)).toEqual({ root: 7n, square: 49n, difference: 7n });
    expect(nearestSquareOf(57n)).toEqual({ root: 8n, square: 64n, difference: -7n });
  });
  it("Carmichael numbers", () => {
    const a = parseInteger("561");
    expect(a.ok && a.value.isCarmichael).toBe(true);
    expect(a.ok && a.value.classifications).toContain("Carmichael");
    const b = parseInteger("341");
    expect(b.ok && b.value.isCarmichael).toBe(false);
  });
});
