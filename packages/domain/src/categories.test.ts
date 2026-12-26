import { describe, expect, it } from "vitest";
import {
  factorize,
  isPrimeDeterministic,
  nextPrime,
  parseChess,
  parseEmoji,
  parseInteger,
  parseShogi,
  parseUnicode,
  previousPrime,
} from "./index";
import { parseKanji } from "./kanji";
import { unicodeName } from "./unicode-names";

describe("integer factorization and primality", () => {
  it("factors balanced semiprimes far beyond trial division", () => {
    const semiprime = (1000000007n * 1000000009n).toString();
    const result = parseInteger(semiprime);
    expect(result.ok && result.value.primeFactors).toEqual([
      { prime: 1000000007n, exponent: 1 },
      { prime: 1000000009n, exponent: 1 },
    ]);
    expect(result.ok && result.value.classifications).toContain("semiprime");
  });

  it("deterministic Miller-Rabin below 2^64 rejects strong pseudoprimes", () => {
    // 3825123056546413051 is a strong pseudoprime to the first 11 prime bases.
    expect(isPrimeDeterministic(3825123056546413051n)).toBe(false);
    expect(isPrimeDeterministic(18446744073709551557n)).toBe(true);
    expect(isPrimeDeterministic(561n)).toBe(false);
  });

  it("neighboring primes are strict", () => {
    expect(previousPrime(42n)).toBe(41n);
    expect(nextPrime(42n)).toBe(43n);
    expect(previousPrime(2n)).toBeNull();
    expect(nextPrime(2n)).toBe(3n);
    const result = parseInteger("1000000");
    expect(result.ok && result.value.previousPrime).toBe(999983n);
    expect(result.ok && result.value.nextPrime).toBe(1000003n);
  });

  it("factorization multiplies back", { timeout: 30_000 }, () => {
    const value = 999999999926000000000693n;
    const factors = factorize(value);
    expect(factors).not.toBeNull();
    const product = factors!.reduce((acc, f) => acc * f.prime ** BigInt(f.exponent), 1n);
    expect(product).toBe(value);
  });
});

function classifications(input: string): readonly string[] {
  const result = parseInteger(input);
  if (!result.ok) throw new Error(result.error);
  return result.value.classifications;
}

describe("integer classifications", () => {
  it("shows only applicable classifications", () => {
    expect(classifications("42")).toContain("composite");
    expect(classifications("42")).toContain("pronic");
    expect(classifications("42")).not.toContain("prime");
    expect(classifications("42")).not.toContain("perfect square");
    expect(classifications("7")).toContain("prime");
    expect(classifications("7")).toContain("Mersenne number");
    expect(classifications("7")).toContain("Mersenne prime");
  });

  it("perfect, abundant, deficient, amicable", () => {
    expect(classifications("28")).toContain("perfect");
    expect(classifications("12")).toContain("abundant");
    expect(classifications("8")).toContain("deficient");
    expect(classifications("220")).toContain("amicable (with 284)");
    expect(classifications("284")).toContain("amicable (with 220)");
    const result = parseInteger("220");
    expect(result.ok && result.value.amicablePartner).toBe(284n);
  });

  it("figurate and sequence numbers", () => {
    expect(classifications("144")).toContain("perfect square");
    expect(classifications("144")).toContain("Fibonacci");
    expect(classifications("27")).toContain("perfect cube");
    expect(classifications("36")).toContain("triangular");
    expect(classifications("36")).toContain("perfect square");
    expect(classifications("35")).toContain("pentagonal");
    expect(classifications("45")).toContain("hexagonal");
    expect(classifications("20")).toContain("tetrahedral");
    expect(classifications("30")).toContain("square pyramidal");
    expect(classifications("11")).toContain("Lucas");
    expect(classifications("42")).toContain("Catalan");
    expect(classifications("17")).toContain("Fermat number");
    expect(classifications("120")).toContain("factorial");
    expect(classifications("210")).toContain("primorial");
    expect(classifications("1024")).toContain("power of two");
  });

  it("digit-based classifications", () => {
    expect(classifications("121")).toContain("palindrome");
    expect(classifications("18")).toContain("Harshad");
    expect(classifications("153")).toContain("narcissistic");
    expect(classifications("19")).toContain("happy");
    expect(classifications("45")).toContain("Kaprekar");
    expect(classifications("22")).toContain("Smith");
  });

  it("prime families", () => {
    expect(classifications("11")).toContain("twin prime");
    expect(classifications("11")).toContain("Sophie Germain prime");
    expect(classifications("23")).toContain("safe prime");
    expect(classifications("13")).toContain("cousin prime");
    expect(classifications("23")).toContain("sexy prime");
  });
});

describe("characters", () => {
  it("unicode by character and code point, with script and properties", () => {
    const result = parseUnicode("U+3042");
    expect(result.ok && result.value.character).toBe("あ");
    expect(result.ok && result.value.block).toBe("Hiragana");
    expect(result.ok && result.value.script).toBe("Hiragana");
    expect(result.ok && result.value.categoryCode).toBe("Lo");
    expect(result.ok && result.value.htmlEntity).toBe("&#x3042;");
    expect(parseUnicode("ab").ok).toBe(false);
    expect(parseUnicode("U+D800").ok).toBe(false);
  });

  it("kanji readings, radical, and strokes from Unihan", () => {
    const result = parseKanji("漢");
    expect(result.ok && result.value.canonical).toBe("U+6F22");
    expect(result.ok && result.value.onReadings).toContain("KAN");
    expect(result.ok && result.value.kunReadings).toContain("KARA");
    expect(result.ok && result.value.radical).toBe(85);
    expect(result.ok && result.value.radicalCharacter).toBe("⽔");
    expect(result.ok && result.value.totalStrokes).toBe(14);
    expect(result.ok && result.value.joyoYear).toBe(2010);
    const sun = parseKanji("日");
    expect(sun.ok && sun.value.onReadings).toContain("NICHI");
    expect(sun.ok && sun.value.totalStrokes).toBe(4);
    expect(parseKanji("あ").ok).toBe(false);
    expect(parseKanji("A").ok).toBe(false);
  });

  it("unicode names, including algorithmic Hangul and CJK", () => {
    expect(unicodeName(0x3042)).toBe("HIRAGANA LETTER A");
    expect(unicodeName(0x1f363)).toBe("SUSHI");
    expect(unicodeName(0x41)).toBe("LATIN CAPITAL LETTER A");
    expect(unicodeName(0xac00)).toBe("HANGUL SYLLABLE GA");
    expect(unicodeName(0xd7a3)).toBe("HANGUL SYLLABLE HIH");
    expect(unicodeName(0x6f22)).toBe("CJK UNIFIED IDEOGRAPH-6F22");
    expect(unicodeName(0xf900)).toBe("CJK COMPATIBILITY IDEOGRAPH-F900");
    expect(unicodeName(0x0378)).toBeNull();
    expect(unicodeName(0xe000)).toBeNull();
    expect(unicodeName(0x00)).toBeNull();
  });

  it("emoji sequences and components", () => {
    const sushi = parseEmoji("🍣");
    expect(sushi.ok && sushi.value.codePoints).toEqual(["U+1F363"]);
    const flag = parseEmoji("🇯🇵");
    expect(flag.ok && flag.value.isFlag).toBe(true);
    expect(flag.ok && flag.value.components[0]?.role).toBe("regional indicator J");
    const keycap = parseEmoji("1️⃣");
    expect(keycap.ok && keycap.value.isKeycap).toBe(true);
    const family = parseEmoji("👨‍👩‍👧");
    expect(family.ok && family.value.hasZwj).toBe(true);
    expect(parseEmoji("a").ok).toBe(false);
    expect(parseEmoji("🍣🍣").ok).toBe(false);
  });
});

describe("chess positions", () => {
  it("start position has 20 legal moves", () => {
    const result = parseChess("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(result.ok && result.value.legalMoveCount).toBe(20);
    expect(result.ok && result.value.status).toBe("normal");
    expect(result.ok && result.value.materialBalance).toBe(0);
    expect(result.ok && result.value.legalMoves).toContain("e2e4");
    expect(result.ok && result.value.legalMoves).toContain("g1f3");
    expect(result.ok && result.value.legalMoves.length).toBe(20);
    expect(result.ok && result.value.boardDiagram).toContain("♔");
  });

  it("kiwipete has 48 legal moves", () => {
    const result = parseChess(
      "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
    );
    expect(result.ok && result.value.legalMoveCount).toBe(48);
  });

  it("checkmate and stalemate", () => {
    const mate = parseChess("rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3");
    expect(mate.ok && mate.value.status).toBe("checkmate");
    expect(mate.ok && mate.value.legalMoveCount).toBe(0);
    const stale = parseChess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(stale.ok && stale.value.status).toBe("stalemate");
  });

  it("rejects illegal positions", () => {
    expect(parseChess("8/8/8/8/8/8/8/8 w - - 0 1").ok).toBe(false);
    // Side not to move in check.
    expect(parseChess("4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1").ok).toBe(false);
    // Castling right without rook.
    expect(parseChess("4k3/8/8/8/8/8/8/4K3 w K - 0 1").ok).toBe(false);
    // Too many promoted pieces for the missing pawns.
    expect(parseChess("4k3/8/8/8/8/8/PPPPPPPP/QQQQK3 w - - 0 1").ok).toBe(false);
    // En passant square with no pawn behind it.
    expect(parseChess("4k3/8/8/8/8/8/8/4K3 w - e6 0 1").ok).toBe(false);
  });
});

describe("shogi positions (position only)", () => {
  it("start position has 30 legal moves", () => {
    const result = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    expect(result.ok && result.value.legalMoveCount).toBe(30);
    expect(result.ok && result.value.status).toBe("normal");
    expect(result.ok && result.value.pieceCounts.find((p) => p.piece === "P")).toEqual({
      piece: "P",
      sente: 9,
      gote: 9,
    });
    expect(result.ok && result.value.legalMoves).toContain("7g7f");
    expect(result.ok && result.value.legalMoves.length).toBe(30);
    expect(result.ok && result.value.boardDiagram).toContain("玉");
  });

  it("hands and promotion", () => {
    const result = parseShogi("lnsgkgsnl/1r5b1/1pppppppp/9/9/9/PPPPPPPP1/1B5R1/LNSGKGSNL w Pp 5");
    expect(result.ok && result.value.pieceCounts.find((p) => p.piece === "P")).toEqual({
      piece: "P",
      sente: 9,
      gote: 9,
    });
  });

  it("rejects illegal positions", () => {
    expect(parseShogi("9/9/9/9/9/9/9/9/9 b - 1").ok).toBe(false);
    // Nifu: two sente pawns on one file.
    expect(parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/P8/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1").ok).toBe(
      false,
    );
    // Dead pawn on the last rank.
    expect(parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/1PPPPPPPP/1B5R1/LNSGKGSNL b - 1").ok).toBe(
      true,
    );
    expect(parseShogi("Pnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1").ok).toBe(
      false,
    );
    // Too many pawns in total.
    expect(parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b P 1").ok).toBe(
      false,
    );
  });
});
