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

import { parseEmoji, parseUnicode } from "./characters";
import { cjkBlockOf } from "./kanji";

describe("characters deepening 5", () => {
  it("unicode escapes and neighbors", () => {
    const r = parseUnicode("U+3042");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.decimalEntity).toBe("&#12354;");
    expect(r.value.pythonEscape).toBe("\\u3042");
    expect(r.value.rustEscape).toBe("\\u{3042}");
    expect(r.value.isAssigned).toBe(true);
    expect(r.value.previousCodePoint).toContain("U+3041");
    expect(r.value.nextCodePoint).toContain("U+3043");
    const astral = parseUnicode("3106C");
    expect(astral.ok && astral.value.pythonEscape).toBe("\\U0003106C");
  });
  it("emoji decoding", () => {
    const flag = parseEmoji("\u{1F1EF}\u{1F1F5}");
    expect(flag.ok && flag.value.flagCountryCode).toBe("JP");
    const keycap = parseEmoji("1\uFE0F\u20E3");
    expect(keycap.ok && keycap.value.keycapBase).toBe("1");
    const england = parseEmoji("\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}");
    expect(england.ok && england.value.tagSubdivision).toBe("gbeng");
    const family = parseEmoji("\u{1F468}\u200D\u{1F469}\u200D\u{1F467}");
    expect(family.ok && family.value.zwjComponents.length).toBe(3);
  });
  it("cjk blocks", () => {
    expect(cjkBlockOf(0x6f22)).toBe("Unified");
    expect(cjkBlockOf(0x3106c)).toBe("Extension G");
    expect(cjkBlockOf(0x3400)).toBe("Extension A");
  });
});

import { parseChess, parseShogi } from "./positions";

describe("positions deepening 5", () => {
  it("chess structure", () => {
    const start = parseChess("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(start.ok).toBe(true);
    if (!start.ok) return;
    expect(start.value.attackedSquaresWhite).toBe(22);
    expect(start.value.hangingWhite).toEqual([]);
    expect(start.value.pawnStructure.white).toEqual({
      doubled: 0,
      isolated: 0,
      passed: 0,
    });
    expect(start.value.openFiles).toBe("none");
    expect(start.value.insufficientMaterial).toBe(false);
    const bare = parseChess("8/8/4k3/8/8/3NK3/8/8 w - - 0 1");
    expect(bare.ok && bare.value.insufficientMaterial).toBe(true);
    const hanging = parseChess("4k3/8/8/3q4/8/8/8/3QK3 w - - 0 1");
    expect(hanging.ok && hanging.value.hangingWhite).toEqual([]); // defended by Ke1
    expect(hanging.ok && hanging.value.hangingBlack).toEqual(["qd5"]);
  });
  it("shogi attack and declaration points", () => {
    const start = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    expect(start.ok).toBe(true);
    if (!start.ok) return;
    expect(start.value.attackedSquaresSente).toBe(start.value.attackedSquaresGote);
    expect(start.value.declarationPointsSente).toBe(0);
    expect(start.value.senteKingInCamp).toBe(false);
    expect(start.value.handCountSente).toBe(0);
    const camp = parseShogi("4K4/9/9/9/9/9/9/9/4k4 b RB 1");
    expect(camp.ok && camp.value.senteKingInCamp).toBe(true);
    expect(camp.ok && camp.value.declarationPointsSente).toBe(10);
    expect(camp.ok && camp.value.handCountSente).toBe(2);
  });
});

import { englishNameOf, factorialNumberSystemOf } from "./integer";

describe("integer deepening 6", () => {
  it("english names", () => {
    expect(englishNameOf(42n)).toBe("forty-two");
    expect(englishNameOf(1111111111111111111n)).toBeNull();
    expect(englishNameOf(1000001n)).toBe("one million one");
    expect(englishNameOf(-7n)).toBe("negative seven");
    expect(englishNameOf(0n)).toBe("zero");
  });
  it("factorial number system and aliquot", () => {
    expect(factorialNumberSystemOf(463n)).toBe("341010");
    expect(factorialNumberSystemOf(0n)).toBe("0");
    const r = parseInteger("28");
    expect(r.ok && r.value.aliquotSum).toBe(28n);
    expect(r.ok && r.value.abundancyIndex).toBe("2");
    const a = parseInteger("12");
    expect(a.ok && a.value.abundancyIndex).toBe("7/3");
    expect(a.ok && a.value.base36).toBe("C");
  });
});

describe("move kinds", () => {
  it("chess", () => {
    const start = parseChess("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(start.ok && start.value.moveKinds).toEqual({
      captures: 0,
      checks: 0,
      promotions: 0,
      castling: 0,
    });
    const queens = parseChess("4k3/8/8/3q4/8/8/8/3QK3 w - - 0 1");
    expect(queens.ok && queens.value.moveKinds.captures).toBe(1);
    expect(queens.ok && queens.value.moveKinds.checks).toBeGreaterThan(0);
  });
  it("shogi", () => {
    const start = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    expect(start.ok && start.value.moveKinds).toEqual({
      captures: 0,
      checks: 0,
      promotions: 0,
      drops: 0,
    });
    const withHand = parseShogi("4k4/9/9/9/9/9/9/9/4K4 b P 1");
    expect(withHand.ok && withHand.value.moveKinds.drops).toBeGreaterThan(0);
  });
});

describe("characters deepening 6", () => {
  it("expanded properties", () => {
    const r = parseUnicode("U+6F22");
    expect(r.ok && r.value.properties).toContain("Ideographic");
    expect(r.ok && r.value.properties).toContain("Unified_Ideograph");
    const paren = parseUnicode("U+0028");
    expect(paren.ok && paren.value.properties).toContain("Bidi_Mirrored");
  });
  it("emoji presentation forms", () => {
    const heart = parseEmoji("\u2764\uFE0F");
    expect(heart.ok && heart.value.withoutVariationSelectors).toBe("\u2764");
    expect(heart.ok && heart.value.textPresentationForm).toBe("\u2764\uFE0E");
    expect(heart.ok && heart.value.emojiPresentationForm).toBe("\u2764\uFE0F");
  });
});

describe("top page shogi examples", () => {
  it("Japanese and USI kifu reach the same position", () => {
    const jp = parseShogi("▲７六歩 △３四歩 ▲２二角成 △同銀");
    const usi = parseShogi("7g7f 3c3d 8h2b+ 3a2b");
    expect(jp.ok).toBe(true);
    expect(usi.ok).toBe(true);
    if (!jp.ok || !usi.ok) return;
    expect(jp.value.canonical).toBe(usi.value.canonical);
    expect(jp.value.movesApplied).toBe(4);
  });
});

describe("date deepening 6", () => {
  it("zodiac, moon, other calendars", () => {
    const r = parseDate("2026-12-26");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.zodiacAnimal).toBe("Horse (午)");
    expect(r.value.isFriday13th).toBe(false);
    expect(r.value.moonAgeApprox).toBeGreaterThanOrEqual(0);
    expect(r.value.moonAgeApprox).toBeLessThan(29.54);
    expect(r.value.otherCalendars.islamic).toContain("1448");
    expect(r.value.otherCalendars.hebrew).toContain("5787");
    const f13 = parseDate("2026-11-13");
    expect(f13.ok && f13.value.isFriday13th).toBe(true);
  });
});

describe("color deepening 6", () => {
  it("nearest named top 3, hue name, deltaE", () => {
    const red = parseColor("#ff0000");
    expect(red.ok && red.value.nearestNamedColors[0]?.name).toBe("red");
    expect(red.ok && red.value.nearestNamedColors.length).toBe(3);
    expect(red.ok && red.value.hueName).toBe("red");
    expect(red.ok && red.value.isGrayscale).toBe(false);
    const gray = parseColor("#808080");
    expect(gray.ok && gray.value.hueName).toBe("achromatic");
    expect(gray.ok && gray.value.isGrayscale).toBe(true);
    const black = parseColor("#000000");
    expect(black.ok && black.value.deltaEBlack).toBe(0);
    expect(black.ok && black.value.deltaEWhite).toBeCloseTo(100);
  });
});

const classesOf = (n: string): readonly string[] => {
  const r = parseInteger(n);
  return r.ok ? r.value.classifications : [];
};

describe("integer classifications deepening", () => {
  it("new classifications", () => {
    expect(classesOf("70")).toContain("weird");
    expect(classesOf("1260")).toContain("vampire");
    expect(classesOf("625")).toContain("automorphic");
    expect(classesOf("52")).toContain("Bell");
    expect(classesOf("51")).toContain("Motzkin");
    expect(classesOf("31")).toContain("Euclid number");
    expect(classesOf("17")).toContain("Leyland");
    expect(classesOf("30")).toContain("sphenic");
    expect(classesOf("36")).toContain("powerful");
    expect(classesOf("12")).toContain("practical");
    expect(classesOf("12")).toContain("refactorable");
    expect(classesOf("13")).toContain("Wilson prime");
    expect(classesOf("1093")).toContain("Wieferich prime");
    expect(classesOf("43")).toContain("Wagstaff prime");
    expect(classesOf("5")).toContain("Chen prime");
  });
});

import * as fc from "fast-check";
import { daysFromCivil, julianCivilFromEpochDays, julianEpochDays } from "./date";

describe("property checks", () => {
  it("zeckendorf summands add up and are non-consecutive", () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 1n, max: 10n ** 18n }), (n) => {
        const z = zeckendorfOf(n);
        if (z === null) return false;
        const sum = z.summands.reduce((a, b) => a + b, 0n);
        return sum === n && !z.fibbinary.includes("11");
      }),
    );
  });
  it("sqrt continued fraction period ends with 2*a0", () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 2n, max: 100000n }), (n) => {
        const cf = sqrtContinuedFractionOf(n);
        if (cf === null) return true;
        return cf.period[cf.period.length - 1] === 2n * cf.a0;
      }),
    );
  });
  it("julian calendar round trip", () => {
    fc.assert(
      fc.property(fc.integer({ min: -200000, max: 200000 }), (epochDays) => {
        const civil = julianCivilFromEpochDays(epochDays);
        return julianEpochDays(civil.year, civil.month, civil.day) === epochDays;
      }),
    );
  });
  it("easter is a Sunday in March or April", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1583, max: 3000 }), (year) => {
        const r = parseDate(`${year}-06-15`);
        if (!r.ok) return false;
        const [y, m, d] = r.value.easterSunday.split("-").map(Number) as [number, number, number];
        const weekday = (((daysFromCivil(y, m, d) + 4) % 7) + 7) % 7;
        return weekday === 0 && (m === 3 || m === 4);
      }),
    );
  });
});

describe("classification performance regression", () => {
  it("large integers classify quickly", () => {
    const start = Date.now();
    const r = parseInteger("1111111111111111111");
    expect(r.ok).toBe(true);
    const semiprime = parseInteger("1000000016000000063");
    expect(semiprime.ok).toBe(true);
    expect(Date.now() - start).toBeLessThan(10000);
  });
});

describe("shogi canonical kifu forms", () => {
  const canonicalJp = "☗7六歩☖3四歩☗2二角成☖同銀";
  const canonicalUsi = "7g7f_3c3d_8h2b+_3a2b";
  it("canonical forms from any input form", () => {
    for (const input of [
      canonicalJp,
      "▲７六歩 △３四歩 ▲２二角成 △同銀",
      "7六歩3四歩2二角成同銀",
      canonicalUsi,
      "7g7f 3c3d 8h2b+ 3a2b",
      "7g7f/3c3d/8h2b+/3a2b",
      "7g7f3c3d8h2b+3a2b",
    ]) {
      const r = parseShogi(input);
      expect(r.ok, input).toBe(true);
      if (!r.ok) continue;
      expect(r.value.kifu).toBe(canonicalUsi);
      expect(r.value.kifuJapanese).toBe(canonicalJp);
    }
  });
  it("slash USI kifu is not mistaken for SFEN, and vice versa", () => {
    const kifu = parseShogi(canonicalUsi);
    expect(kifu.ok && kifu.value.inputKind).toBe("usi-kifu");
    const sfen = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    expect(sfen.ok && sfen.value.inputKind).toBe("sfen");
    expect(sfen.ok && sfen.value.kifu).toBeNull();
  });
  it("drop moves in concatenated and slash USI", () => {
    // 7g7f 3c3d 8h2b+ 3a2b B*4e ... bishop drop after capture.
    const slash = parseShogi("7g7f_3c3d_8h2b+_3a2b/B*4e");
    const concat = parseShogi("7g7f3c3d8h2b+3a2bB*4e");
    expect(slash.ok).toBe(true);
    expect(concat.ok).toBe(true);
    if (!slash.ok || !concat.ok) return;
    expect(slash.value.kifu).toBe("7g7f_3c3d_8h2b+_3a2b_B*4e");
    expect(concat.value.canonical).toBe(slash.value.canonical);
    expect(slash.value.kifuJapanese).toContain("☗4五角打");
  });
});

describe("digit and calendar extras", () => {
  it("digit product and alternating digit sum", () => {
    const r = parseInteger("12345");
    expect(r.ok && r.value.digitProduct).toBe(120n);
    expect(r.ok && r.value.alternatingDigitSum).toBe(3);
    const m = parseInteger("121");
    expect(m.ok && m.value.alternatingDigitSum).toBe(0);
  });
  it("zodiac sign and season", () => {
    const r = parseDate("2026-12-26");
    expect(r.ok && r.value.zodiacSign).toBe("Capricorn");
    expect(r.ok && r.value.season).toBe("Winter");
    const r2 = parseDate("2000-07-20");
    expect(r2.ok && r2.value.zodiacSign).toBe("Cancer");
    expect(r2.ok && r2.value.season).toBe("Summer");
  });
});

describe("checking and capturing moves", () => {
  it("chess: Qh4# is a checking move", () => {
    const r = parseChess("rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2");
    expect(r.ok && r.value.checkingMoves).toContain("d8h4");
    expect(r.ok && r.value.checkingMoves.length).toBe(r.ok ? r.value.moveKinds.checks : -1);
  });
  it("shogi initial position has no checks or captures", () => {
    const r = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    expect(r.ok && r.value.checkingMoves).toEqual([]);
    expect(r.ok && r.value.capturingMoves).toEqual([]);
  });
});

const classificationsOfInput = (n: string) => {
  const r = parseInteger(n);
  return r.ok ? r.value.classifications : [];
};

describe("more classifications", () => {
  it("Dudeney, Moran, digit economy", () => {
    expect(classificationsOfInput("512")).toContain("Dudeney");
    expect(classificationsOfInput("18")).toContain("Moran");
    expect(classificationsOfInput("1024")).toContain("frugal");
    expect(classificationsOfInput("49")).toContain("economical");
    expect(classificationsOfInput("22")).toContain("extravagant");
  });
  it("emirp, circular prime, palindromic prime", () => {
    expect(classificationsOfInput("13")).toContain("emirp");
    expect(classificationsOfInput("13")).toContain("circular prime");
    expect(classificationsOfInput("131")).toContain("palindromic prime");
    expect(classificationsOfInput("131")).not.toContain("emirp");
  });
});

describe("large input robustness", () => {
  it("30-digit repunit of 9s classifies without hanging", () => {
    // Regression: multiplicative persistence used Number arithmetic and
    // looped forever once the digit product overflowed to exponent form.
    const r = parseInteger("9".repeat(30));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.digitSum).toBe(270);
    expect(r.value.digitProduct).toBe(9n ** 30n);
    expect(r.value.classifications).toContain("palindrome");
  });
  it("rejects more than 1000 digits", () => {
    expect(parseInteger("1".repeat(1001)).ok).toBe(false);
  });
});

describe("next Friday the 13th", () => {
  it("finds the next one strictly after", () => {
    const r = parseDate("2026-12-26");
    expect(r.ok && r.value.nextFriday13th).toBe("2027-08-13");
    const onDay = parseDate("2027-08-13");
    expect(onDay.ok && onDay.value.isFriday13th).toBe(true);
    expect(onDay.ok && onDay.value.nextFriday13th).not.toBe("2027-08-13");
  });
});

describe("factorial and triangular values", () => {
  it("computes n! and T_n within bounds", () => {
    const r = parseInteger("10");
    expect(r.ok && r.value.factorialValue).toBe(3628800n);
    expect(r.ok && r.value.triangularValue).toBe(55n);
    expect(r.ok && r.value.sumOfSquaresValue).toBe(385n);
    expect(r.ok && r.value.primorialValue).toBe(210n);
    const big = parseInteger("101");
    expect(big.ok && big.value.factorialValue).toBeNull();
    const neg = parseInteger("-3");
    expect(neg.ok && neg.value.triangularValue).toBeNull();
  });
});

describe("multiply perfect and superperfect", () => {
  it("120 is multiply perfect k=3; 4 and 16 are superperfect", () => {
    expect(classificationsOfInput("120")).toContain("multiply perfect (k=3)");
    expect(classificationsOfInput("4")).toContain("superperfect");
    expect(classificationsOfInput("16")).toContain("superperfect");
    expect(classificationsOfInput("6")).not.toContain("superperfect");
  });
});

describe("unicode printable", () => {
  it("letters printable, controls not", () => {
    const a = parseUnicode("0041");
    expect(a.ok && a.value.isPrintable).toBe(true);
    const nul = parseUnicode("0000");
    expect(nul.ok && nul.value.isPrintable).toBe(false);
  });
});

describe("smooth classifications", () => {
  it("regular and humble", () => {
    expect(classificationsOfInput("60")).toContain("regular (5-smooth)");
    expect(classificationsOfInput("42")).toContain("humble (7-smooth)");
    expect(classificationsOfInput("11")).not.toContain("humble (7-smooth)");
  });
});

describe("semiperfect", () => {
  it("12 and 20 semiperfect, 70 weird not semiperfect", () => {
    expect(classificationsOfInput("12")).toContain("semiperfect");
    expect(classificationsOfInput("20")).toContain("semiperfect");
    expect(classificationsOfInput("70")).toContain("weird");
    expect(classificationsOfInput("70")).not.toContain("semiperfect");
  });
});
