import { describe, expect, it } from "vitest";
import {
  japaneseHoliday,
  parseChess,
  parseColor,
  parseDate,
  parseInteger,
  parseShogi,
  primePiExact,
  simulateColorVision,
} from "./index";
import { UNICODE_NAMES_VERSION, unicodeName } from "./unicode-names";

describe("prime counting", () => {
  it("exact pi(x) by sieve", () => {
    expect(primePiExact(0n)).toBe(0);
    expect(primePiExact(1n)).toBe(0);
    expect(primePiExact(2n)).toBe(1);
    expect(primePiExact(10n)).toBe(4);
    expect(primePiExact(100n)).toBe(25);
    expect(primePiExact(1000n)).toBe(168);
    expect(primePiExact(1_000_000n)).toBe(78498);
    expect(primePiExact(-5n)).toBeNull();
    expect(primePiExact(10_000_001n)).toBeNull();
  });

  it("approximations bracket the exact value at 1000", () => {
    const result = parseInteger("1000");
    if (!result.ok) throw new Error(result.error);
    expect(result.value.primePi).toBe(168);
    // 1000/ln(1000) = 144.76..., 1000/(ln(1000)-1) = 169.27...
    expect(result.value.primePiApprox).toBeCloseTo(144.76, 2);
    expect(result.value.primePiApproxLegendre).toBeCloseTo(169.27, 2);
    expect(result.value.divisors).toContain(125n);
  });
});

describe("unicode names at 18.0.0", () => {
  it("version matches the Unihan table", () => {
    expect(UNICODE_NAMES_VERSION).toBe("18.0.0");
  });

  it("names assigned after 15.0.0 are stored", () => {
    expect(unicodeName(0x1fae9)).toBe("FACE WITH BAGS UNDER EYES");
    expect(unicodeName(0x1fabe)).toBe("LEAFLESS TREE");
  });

  it("pattern ranges derive names", () => {
    expect(unicodeName(0x17000)).toBe("TANGUT IDEOGRAPH-17000");
    expect(unicodeName(0x18e00)).toBe("JURCHEN CHARACTER-18E00");
    expect(unicodeName(0x3d000)).toBe("SMALL SEAL CHARACTER-3D000");
    expect(unicodeName(0x323b0)).toBe("CJK UNIFIED IDEOGRAPH-323B0");
    expect(unicodeName(0x2ebf0)).toBe("CJK UNIFIED IDEOGRAPH-2EBF0");
    expect(unicodeName(0x13460)).toBe("EGYPTIAN HIEROGLYPH-13460");
    expect(unicodeName(0x18b00)).toBe("KHITAN SMALL SCRIPT CHARACTER-18B00");
    expect(unicodeName(0x1b170)).toBe("NUSHU CHARACTER-1B170");
    expect(unicodeName(0x2f800)).toBe("CJK COMPATIBILITY IDEOGRAPH-2F800");
  });
});

describe("material scores", () => {
  it("chess start position is 39 against 39", () => {
    const result = parseChess("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    if (!result.ok) throw new Error(result.error);
    expect(result.value.materialWhite).toBe(39);
    expect(result.value.materialBlack).toBe(39);
    expect(result.value.materialBalance).toBe(0);
  });

  it("chess material difference counts the missing queen", () => {
    const result = parseChess("rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    if (!result.ok) throw new Error(result.error);
    expect(result.value.materialBalance).toBe(9);
  });

  it("shogi start position is balanced including hands", () => {
    const result = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    if (!result.ok) throw new Error(result.error);
    // Per side: 9P + 2L + 2N + 2S + 2G + B + R = 9+6+6+10+12+8+10 = 61.
    expect(result.value.materialSente).toBe(61);
    expect(result.value.materialGote).toBe(61);
    expect(result.value.materialBalance).toBe(0);
  });

  it("shogi hands and promoted pieces score", () => {
    // Sente has a rook in hand and a promoted pawn; gote is missing both.
    const result = parseShogi("4k4/9/9/9/9/9/9/9/4K3+R b R 1");
    if (!result.ok) throw new Error(result.error);
    expect(result.value.materialSente).toBe(14 + 10);
    expect(result.value.materialGote).toBe(0);
    expect(result.value.materialBalance).toBe(24);
  });
});

describe("japanese holidays", () => {
  it("fixed dates and Happy Mondays", () => {
    expect(japaneseHoliday(2026, 1, 1)).toBe("元日");
    expect(japaneseHoliday(2026, 1, 12)).toBe("成人の日");
    expect(japaneseHoliday(2026, 2, 23)).toBe("天皇誕生日");
    expect(japaneseHoliday(2026, 7, 20)).toBe("海の日");
    expect(japaneseHoliday(2026, 8, 11)).toBe("山の日");
    expect(japaneseHoliday(2026, 1, 2)).toBeNull();
  });

  it("equinoxes", () => {
    expect(japaneseHoliday(2026, 3, 20)).toBe("春分の日");
    expect(japaneseHoliday(2026, 9, 23)).toBe("秋分の日");
  });

  it("citizens' holiday between Respect for the Aged Day and the equinox", () => {
    // 2026: 敬老の日 Sep 21 (Mon), 秋分の日 Sep 23 (Wed), Sep 22 is sandwiched.
    expect(japaneseHoliday(2026, 9, 21)).toBe("敬老の日");
    expect(japaneseHoliday(2026, 9, 22)).toBe("国民の休日");
  });

  it("substitute holiday after a Sunday holiday", () => {
    // 2026-05-03 憲法記念日 is a Sunday; May 4 and 5 are holidays, so the
    // substitute lands on May 6.
    expect(japaneseHoliday(2026, 5, 3)).toBe("憲法記念日");
    expect(japaneseHoliday(2026, 5, 6)).toBe("振替休日");
  });

  it("outside the computable range", () => {
    expect(japaneseHoliday(2021, 1, 1)).toBeNull();
    expect(japaneseHoliday(2100, 1, 1)).toBeNull();
    const result = parseDate("2026-01-01");
    expect(result.ok && result.value.japaneseHoliday).toBe("元日");
  });
});

describe("color vision simulation", () => {
  it("pure red under each deficiency", () => {
    const red = { red: 255, green: 0, blue: 0 };
    expect(simulateColorVision(red, "protanopia")).toBe("#271d00");
    expect(simulateColorVision(red, "deuteranopia")).toBe("#5e4700");
    expect(simulateColorVision(red, "tritanopia")).toBe("#ff0001");
  });

  it("gray is unchanged and achromatopsia is grayscale", () => {
    const gray = { red: 128, green: 128, blue: 128 };
    expect(simulateColorVision(gray, "protanopia")).toBe("#808080");
    expect(simulateColorVision(gray, "deuteranopia")).toBe("#808080");
    const result = parseColor("ff0000");
    if (!result.ok) throw new Error(result.error);
    expect(result.value.colorVision.achromatopsia).toBe(result.value.grayscale);
    expect(result.value.colorVision.protanopia).toBe("#271d00");
  });
});
