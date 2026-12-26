import { describe, expect, it } from "vitest";
import { parseColor, wcagGrades } from "./color";
import { parseDate, sexagenary } from "./date";
import { emojiName } from "./emoji-names";
import { parseKanji } from "./kanji";
import { collatzOf, goldbachOf, parseInteger } from "./integer";
import { parseChess, parseShogi } from "./positions";
import { parseUnicode } from "./characters";
import { unicodeClasses } from "./unicode-classes";

describe("integer deepening", () => {
  it("computes Collatz steps and peak", () => {
    expect(collatzOf(27n)).toEqual({ steps: 111, peak: 9232n });
    expect(collatzOf(1n)).toEqual({ steps: 0, peak: 1n });
    expect(collatzOf(0n)).toBeNull();
  });
  it("counts Goldbach partitions", () => {
    expect(goldbachOf(100n)).toEqual({ count: 6, first: [3, 97], last: [47, 53] });
    expect(goldbachOf(99n)).toBeNull();
    expect(goldbachOf(4n)?.count).toBe(1);
  });
  it("reports the divisor median", () => {
    const result = parseInteger("12");
    expect(result.ok && result.value.divisorMedian).toBe(3.5);
  });
});

describe("date deepening", () => {
  it("computes sexagenary year and day", () => {
    const result = parseDate("2026-12-26");
    expect(result.ok && result.value.sexagenaryYear).toBe("丙午");
    expect(sexagenary(0)).toBe("甲子");
    expect(sexagenary(54)).toBe("戊午");
  });
  it("finds the current and next solar terms", () => {
    const result = parseDate("2026-12-26");
    expect(result.ok && result.value.solarTerm?.current).toBe("冬至");
    expect(result.ok && result.value.solarTerm?.next).toBe("小寒");
  });
  it("converts to lunar date and Japanese era", () => {
    const result = parseDate("2026-12-26");
    expect(result.ok && result.value.lunarDate).toContain("18");
    expect(result.ok && result.value.japaneseEra).toBe("令和8年");
  });
});

describe("color deepening", () => {
  it("rotates hues for harmonies", () => {
    const result = parseColor("ff0000");
    expect(result.ok && result.value.harmonies.triadic).toEqual(["#00ff00", "#0000ff"]);
    expect(result.ok && result.value.harmonies.tetradic[1]).toBe("#00ffff");
  });
  it("grades WCAG contrast", () => {
    expect(wcagGrades(21)).toEqual({ aaLarge: true, aa: true, aaa: true });
    expect(wcagGrades(4.5)).toEqual({ aaLarge: true, aa: true, aaa: false });
    expect(wcagGrades(2)).toEqual({ aaLarge: false, aa: false, aaa: false });
  });
});

describe("character deepening", () => {
  it("reports normalization forms and case mappings", () => {
    const result = parseUnicode("ﬀ");
    expect(result.ok && result.value.normalization.nfkc).toEqual(["U+0066", "U+0066"]);
    const eacute = parseUnicode("é");
    expect(eacute.ok && eacute.value.normalization.nfd).toEqual(["U+0065", "U+0301"]);
    expect(eacute.ok && eacute.value.uppercase).toBe("É");
  });
  it("reports bidi and combining classes", () => {
    expect(unicodeClasses(0x61)).toMatchObject({ bidiClass: "L", combiningClass: 0, age: "1.1" });
    expect(unicodeClasses(0x5d0).bidiClass).toBe("R");
    expect(unicodeClasses(0x301)).toMatchObject({ bidiClass: "NSM", combiningClass: 230 });
    expect(unicodeClasses(0x627).bidiClass).toBe("AL");
  });
  it("reports kanji variants", () => {
    const result = parseKanji("国");
    expect(result.ok && result.value.traditionalVariants).toContain("國");
    const kan = parseKanji("漢");
    expect(kan.ok && kan.value.simplifiedVariants).toContain("汉");
  });
  it("looks up CLDR emoji names", () => {
    expect(emojiName([0x1f363])?.cldrName).toBe("sushi");
    expect(emojiName([0x1f363])?.status).toBe("fully-qualified");
    expect(emojiName([0x61])).toBeNull();
  });
});

describe("position normalization and symmetry", () => {
  it("normalizes FEN runs, castling order, and en passant", () => {
    const result = parseChess("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
    expect(result.ok && result.value.canonical).toBe("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
    const noCapture = parseChess("4k3/8/8/3p4/8/8/8/4K3 w - d6 0 1");
    expect(noCapture.ok && noCapture.value.canonical).toBe("4k3/8/8/3p4/8/8/8/4K3 w - - 0 1");
    const runs = parseChess("3 1k3/8/8/8/8/8/8/4K3 w - - 0 1".replace(" ", ""));
    expect(runs.ok).toBe(true);
  });
  it("detects chess symmetry of the initial position", () => {
    const result = parseChess("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    // Queen/king placement breaks both symmetries in the initial position.
    expect(result.ok && result.value.symmetry.rotationColorSwap).toBe(false);
    expect(result.ok && result.value.symmetry.fileMirror).toBe(false);
    const kings = parseChess("4k3/8/8/8/8/8/8/3K4 w - - 0 1");
    expect(kings.ok && kings.value.symmetry.rotationColorSwap).toBe(true);
  });
  it("normalizes SFEN hands order and counts", () => {
    const result = parseShogi("4k4/9/9/9/9/9/9/9/4K4 b p2P 1");
    expect(result.ok && result.value.canonical).toBe("4k4/9/9/9/9/9/9/9/4K4 b 2Pp 1");
    const initial = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    expect(initial.ok && initial.value.rotationSymmetric).toBe(true);
  });
});
