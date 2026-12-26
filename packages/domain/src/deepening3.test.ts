import { describe, expect, it } from "vitest";
import { parseEmoji } from "./characters";
import { nearestNamedColor, parseColor } from "./color";
import { civilFromIsoWeekDate, parseDate } from "./date";
import { parseInteger, twinPrimeIndexOf } from "./integer";
import { parseKanji } from "./kanji";
import { parseChess, parseShogi } from "./positions";
import { unicodeClasses } from "./unicode-classes";

describe("integer prime gaps and bit properties", () => {
  it("reports gaps to neighboring primes", () => {
    const result = parseInteger("100");
    expect(result.ok && result.value.primeGapBelow).toBe(3n); // 97
    expect(result.ok && result.value.primeGapAbove).toBe(1n); // 101
  });
  it("indexes twin prime pairs from 1", () => {
    // Pairs: (3,5), (5,7), (11,13), (17,19), (29,31).
    expect(twinPrimeIndexOf(3n)).toBe(1);
    expect(twinPrimeIndexOf(5n)).toBe(1);
    expect(twinPrimeIndexOf(7n)).toBe(2);
    expect(twinPrimeIndexOf(11n)).toBe(3);
    expect(twinPrimeIndexOf(13n)).toBe(3);
    expect(twinPrimeIndexOf(31n)).toBe(5);
    expect(twinPrimeIndexOf(23n)).toBeNull();
    expect(twinPrimeIndexOf(100n)).toBeNull();
  });
  it("computes bit length, popcount, trailing zeros, hex digits", () => {
    const result = parseInteger("255");
    expect(result.ok && result.value.bitLength).toBe(8);
    expect(result.ok && result.value.popcount).toBe(8);
    expect(result.ok && result.value.trailingZeroBits).toBe(0);
    expect(result.ok && result.value.hexadecimalDigits).toBe(2);
    expect(result.ok && result.value.hexadecimalDigitSum).toBe(30);
    const power = parseInteger("-40");
    expect(power.ok && power.value.bitLength).toBe(6);
    expect(power.ok && power.value.trailingZeroBits).toBe(3);
    const zero = parseInteger("0");
    expect(zero.ok && zero.value.bitLength).toBe(0);
    expect(zero.ok && zero.value.trailingZeroBits).toBeNull();
  });
});

describe("date julian date and ISO week round trip", () => {
  it("gives Julian dates at midnight and noon UTC", () => {
    const result = parseDate("1970-01-01");
    expect(result.ok && result.value.julianDateMidnight).toBe(2440587.5);
    expect(result.ok && result.value.julianDateNoon).toBe(2440588);
    expect(result.ok && result.value.daysSince2000).toBe(-10957);
  });
  it("round-trips ISO week dates", () => {
    for (const input of ["1970-01-01", "2026-12-26", "2020-12-31", "2021-01-01", "0001-01-01"]) {
      const result = parseDate(input);
      if (!result.ok) throw new Error(input);
      const back = civilFromIsoWeekDate(
        result.value.isoWeekYear,
        result.value.isoWeek,
        result.value.isoWeekday,
      );
      expect(back).toEqual({
        year: result.value.year,
        month: result.value.month,
        day: result.value.day,
      });
    }
    expect(civilFromIsoWeekDate(2021, 53, 1)).toBeNull(); // 2021 has 52 ISO weeks
    expect(civilFromIsoWeekDate(2020, 53, 4)).toEqual({ year: 2020, month: 12, day: 31 });
  });
});

describe("nearest CSS named color", () => {
  it("finds exact named colors with deltaE 0", () => {
    expect(nearestNamedColor({ red: 255, green: 0, blue: 0 })).toEqual({
      name: "red",
      hex: "ff0000",
      deltaE: 0,
    });
    const result = parseColor("f0f8ff");
    expect(result.ok && result.value.nearestNamedColor.name).toBe("aliceblue");
  });
  it("finds a near miss", () => {
    const near = nearestNamedColor({ red: 254, green: 1, blue: 1 });
    expect(near.name).toBe("red");
    expect(near.deltaE).toBeGreaterThan(0);
    expect(near.deltaE).toBeLessThan(2);
  });
});

describe("unicode age and block range", () => {
  it("reports age and full block for hiragana", () => {
    const classes = unicodeClasses(0x3042);
    expect(classes.age).toBe("1.1");
    expect(classes.block).toEqual({
      name: "Hiragana",
      start: 0x3040,
      end: 0x309f,
      size: 96,
      offset: 2,
    });
  });
  it("reports newer ages and unassigned code points", () => {
    expect(unicodeClasses(0x1fae9).age).toBe("16.0"); // face with bags under eyes
    expect(unicodeClasses(0x0378).age).toBeNull();
  });
});

describe("emoji skin tone variations", () => {
  it("expands a modifier base into five variations", () => {
    const result = parseEmoji("👍");
    expect(result.ok && result.value.skinToneVariations).toEqual(["👍🏻", "👍🏼", "👍🏽", "👍🏾", "👍🏿"]);
  });
  it("replaces an existing modifier and skips non-bases", () => {
    const toned = parseEmoji("👍🏽");
    expect(toned.ok && toned.value.skinToneVariations[0]).toBe("👍🏻");
    const sushi = parseEmoji("🍣");
    expect(sushi.ok && sushi.value.skinToneVariations).toEqual([]);
  });
});

describe("kanji grade label", () => {
  it("labels elementary grades and joyo membership", () => {
    const result = parseKanji("漢");
    expect(result.ok && result.value.gradeLabel).toBe("小学校4年");
    expect(result.ok && result.value.isJoyo).toBe(true);
  });
});

describe("position hashes", () => {
  const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  it("hashes chess positions deterministically and sensitively", () => {
    const first = parseChess(fen);
    const second = parseChess(fen);
    expect(first.ok && first.value.zobristHash).toMatch(/^[0-9a-f]{16}$/);
    expect(first.ok && second.ok && first.value.zobristHash).toBe(
      second.ok ? second.value.zobristHash : "",
    );
    const blackToMove = parseChess(fen.replace(" w ", " b "));
    expect(blackToMove.ok && blackToMove.value.zobristHash).not.toBe(
      first.ok ? first.value.zobristHash : "",
    );
    const noCastling = parseChess(fen.replace("KQkq", "-"));
    expect(noCastling.ok && noCastling.value.zobristHash).not.toBe(
      first.ok ? first.value.zobristHash : "",
    );
  });
  it("hashes shogi positions ignoring the move number", () => {
    const sfen = "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1";
    const first = parseShogi(sfen);
    const later = parseShogi(sfen.replace(/ 1$/, " 41"));
    expect(first.ok && first.value.positionHash).toMatch(/^[0-9a-f]{16}$/);
    expect(first.ok && later.ok && first.value.positionHash).toBe(
      later.ok ? later.value.positionHash : "",
    );
    const goteToMove = parseShogi(sfen.replace(" b ", " w "));
    expect(goteToMove.ok && goteToMove.value.positionHash).not.toBe(
      first.ok ? first.value.positionHash : "",
    );
  });
});

describe("CJK extension G kanji and bare-hex unicode parameter", () => {
  it("accepts U+3106C as kanji (Extension G)", () => {
    const result = parseKanji("𱁬");
    expect(result.ok && result.value.codePoint).toBe(0x3106c);
    expect(result.ok && result.value.isKanji).toBe(true);
    expect(result.ok && result.value.block).toBe("CJK Unified Ideographs Extension G");
  });
  it("normalizes U+3106C and 3106c to the bare-hex query value", async () => {
    const { parseUnicode } = await import("./characters");
    for (const input of ["U+3106C", "3106C", "3106c", "𱁬"]) {
      const result = parseUnicode(input);
      expect(result.ok && result.value.queryValue).toBe("3106C");
      expect(result.ok && result.value.canonical).toBe("U+3106C");
    }
    const hiragana = parseUnicode("3042");
    expect(hiragana.ok && hiragana.value.queryValue).toBe("3042");
  });
});
