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

import { parseChess } from "./positions";

describe("legal move successors", () => {
  it("chess successors are canonical FENs of the next position", () => {
    const r = parseChess("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.legalMoveSuccessors).toHaveLength(20);
    const e4 = r.value.legalMoveSuccessors.find((m) => m.move === "e2e4");
    expect(e4?.canonical).toBe("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1");
    for (const { canonical } of r.value.legalMoveSuccessors)
      expect(parseChess(canonical).ok).toBe(true);
  });
});

describe("precomputation-first factorization", () => {
  it("factors within the precomputed range by table trial division", () => {
    const r = parseInteger("99999999999999"); // < 10^14
    expect(r.ok && r.value.factorizationMethod).toBe("precomputed");
    const small = parseInteger("999999937"); // prime below 10^9, above table
    expect(small.ok && small.value.primalityMethod).toBe("deterministic");
    const inTable = parseInteger("9999991");
    expect(inTable.ok && inTable.value.primalityMethod).toBe("precomputed");
  });
});
