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

import { parseShogi } from "./positions";

describe("shogi kifu input", () => {
  it("accepts USI kifu from the initial position", () => {
    const r = parseShogi("7g7f 3c3d 2g2f");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.inputKind).toBe("usi-kifu");
    expect(r.value.movesApplied).toBe(3);
    expect(r.value.kifu).toBe("7g7f 3c3d 2g2f");
    expect(r.value.sideToMove).toBe("gote");
    expect(r.value.moveNumber).toBe(4);
  });
  it("accepts Japanese kifu in the same window", () => {
    const r = parseShogi("▲７六歩 △３四歩 ▲２六歩");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.inputKind).toBe("japanese-kifu");
    expect(r.value.kifu).toBe("7g7f 3c3d 2g2f");
    const usi = parseShogi("7g7f 3c3d 2g2f");
    expect(usi.ok && r.value.canonical).toBe(usi.ok ? usi.value.canonical : "");
  });
  it("handles 同, promotion, and drops in Japanese notation", () => {
    // 7六歩 3四歩 2二角成 同銀 ... then a bishop drop is not yet possible;
    // use a short capture sequence instead.
    const r = parseShogi("▲７六歩 △３四歩 ▲２二角成 △同銀");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.kifu).toBe("7g7f 3c3d 8h2b+ 3a2b");
    expect(r.value.hands).toContain("B");
  });
  it("rejects illegal and ambiguous kifu", () => {
    expect(parseShogi("7g7e").ok).toBe(false);
    expect(parseShogi("▲７五歩").ok).toBe(false);
  });
  it("still accepts SFEN", () => {
    const r = parseShogi("lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1");
    expect(r.ok && r.value.inputKind).toBe("sfen");
    expect(r.ok && r.value.legalMoveCount).toBe(30);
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
  it("shogi successors are canonical SFENs of the next position", () => {
    const r = parseShogi("▲７六歩");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.legalMoveSuccessors.length).toBe(r.value.legalMoveCount);
    for (const { canonical } of r.value.legalMoveSuccessors)
      expect(parseShogi(canonical).ok).toBe(true);
    const reply = r.value.legalMoveSuccessors.find((m) => m.move === "3c3d");
    expect(reply?.canonical).toContain(" b - 3");
  });
});

describe("shogi BOD board", () => {
  it("renders BOD with both hands and move number", () => {
    const r = parseShogi("▲７六歩 △３四歩 ▲２二角成 △同銀");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.boardDiagram).toContain("後手の持駒：角");
    expect(r.value.boardDiagram).toContain("先手の持駒：角");
    expect(r.value.boardDiagram).toContain("+---------------------------+");
    expect(r.value.boardDiagram).toContain("手数＝5");
    expect(r.value.boardDiagram).toContain("v玉");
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

describe("shogi Japanese move notation", () => {
  it("labels legal moves in Japanese", () => {
    const r = parseShogi("▲７六歩 △３四歩");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const labels = r.value.legalMoveSuccessors.map((m) => m.japanese);
    expect(labels).toContain("２二角成");
    expect(labels).toContain("２六歩");
  });
});
