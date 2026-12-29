import { err, ok, type Result } from "./result";

export interface ChessData {
  readonly canonical: string;
  readonly sideToMove: "white" | "black";
  readonly castling: string;
  readonly enPassant: string;
  readonly halfmoveClock: number;
  readonly fullmoveNumber: number;
  readonly pieceCounts: readonly {
    readonly piece: string;
    readonly white: number;
    readonly black: number;
  }[];
  /** Material scores with pawn 1, knight 3, bishop 3, rook 5, queen 9. */
  readonly materialWhite: number;
  readonly materialBlack: number;
  /** materialWhite - materialBlack. */
  readonly materialBalance: number;
  readonly whiteKingInCheck: boolean;
  readonly blackKingInCheck: boolean;
  readonly legalMoveCount: number;
  readonly legalMoves: readonly string[];
  /** Each legal move with the canonical FEN of the resulting position. */
  readonly legalMoveSuccessors: readonly { readonly move: string; readonly canonical: string }[];
  readonly boardDiagram: string;
  readonly status: "normal" | "check" | "checkmate" | "stalemate";
  /** Board-only symmetry: file mirror, and 180-degree rotation with colors swapped. */
  readonly symmetry: { readonly fileMirror: boolean; readonly rotationColorSwap: boolean };
  /**
   * Deterministic 64-bit Zobrist hash (hex) of board, side to move,
   * castling rights, and en passant file. Keys are splitmix64 outputs
   * from a fixed seed, so the hash is stable across runs and versions of
   * this code; it is not Polyglot-compatible.
   */
  readonly zobristHash: string;
  /** Squares attacked by each side (pseudo-legal attacks, pins ignored). */
  readonly attackedSquaresWhite: number;
  readonly attackedSquaresBlack: number;
  /** Non-king pieces attacked and not defended, as "Qd1" style labels. */
  readonly hangingWhite: readonly string[];
  readonly hangingBlack: readonly string[];
  /** Pawn structure counts per side. */
  readonly pawnStructure: {
    readonly white: { doubled: number; isolated: number; passed: number };
    readonly black: { doubled: number; isolated: number; passed: number };
  };
  readonly bishopPairWhite: boolean;
  readonly bishopPairBlack: boolean;
  /** Files with no pawns of either side / of one side, as file letters. */
  readonly openFiles: string;
  readonly halfOpenFilesWhite: string;
  readonly halfOpenFilesBlack: string;
  /** FIDE insufficient mating material (K-K, K+minor-K, K+B-K+B same color). */
  readonly insufficientMaterial: boolean;
  /** Legal move counts by kind. */
  readonly moveKinds: {
    readonly captures: number;
    readonly checks: number;
    readonly promotions: number;
    readonly castling: number;
  };
  /** Legal moves giving check / capturing, in UCI notation. */
  readonly checkingMoves: readonly string[];
  readonly capturingMoves: readonly string[];
}

const CHESS_VALUES: Readonly<Record<string, number>> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

type ChessBoard = (string | null)[];

export function parseChess(input: string): Result<ChessData> {
  const fields = input.trim().split(/\s+/);
  if (fields.length !== 6) return err("Expected a FEN with six fields.");
  const [boardField, side, castling, enPassant, halfmove, fullmove] = fields as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  const ranks = boardField.split("/");
  if (ranks.length !== 8) return err("FEN board must have eight ranks.");
  const board: ChessBoard = [];
  for (const rank of ranks) {
    const row: (string | null)[] = [];
    for (const ch of rank) {
      if (/[1-8]/.test(ch)) row.push(...Array<null>(Number(ch)).fill(null));
      else if (/[pnbrqkPNBRQK]/.test(ch)) row.push(ch);
      else return err(`Invalid FEN board character: ${ch}`);
    }
    if (row.length !== 8) return err("Each FEN rank must total eight squares.");
    board.push(...row);
  }
  if (side !== "w" && side !== "b") return err("FEN side to move must be w or b.");
  if (!/^(-|[KQkq]{1,4})$/.test(castling) || new Set(castling).size !== castling.length)
    return err("Invalid FEN castling field.");
  if (!/^(-|[a-h][36])$/.test(enPassant)) return err("Invalid FEN en passant field.");
  if (!/^\d+$/.test(halfmove) || !/^[1-9]\d*$/.test(fullmove))
    return err("FEN halfmove clock and fullmove number must be integers, fullmove at least 1.");
  const count = (piece: string) => board.filter((p) => p === piece).length;
  if (count("K") !== 1 || count("k") !== 1)
    return err("Position must contain exactly one white king and one black king.");
  if (board.some((p, i) => (p === "P" || p === "p") && (i < 8 || i >= 56)))
    return err("Pawns must not stand on the first or eighth rank.");
  for (const white of [true, false]) {
    const pawns = count(white ? "P" : "p");
    if (pawns > 8) return err("A side must not have more than eight pawns.");
    const total = board.filter(
      (p) => p !== null && (white ? p === p.toUpperCase() : p === p.toLowerCase()),
    ).length;
    if (total > 16) return err("A side must not have more than sixteen pieces.");
    const promoted =
      Math.max(0, count(white ? "Q" : "q") - 1) +
      Math.max(0, count(white ? "R" : "r") - 2) +
      Math.max(0, count(white ? "B" : "b") - 2) +
      Math.max(0, count(white ? "N" : "n") - 2);
    if (promoted > 8 - pawns) return err("Promoted pieces exceed the number of missing pawns.");
  }
  const castlingHome: Readonly<Record<string, readonly [number, string, number, string]>> = {
    K: [60, "K", 63, "R"],
    Q: [60, "K", 56, "R"],
    k: [4, "k", 7, "r"],
    q: [4, "k", 0, "r"],
  };
  if (castling !== "-")
    for (const right of castling) {
      const [kingSquare, king, rookSquare, rook] = castlingHome[right]!;
      if (board[kingSquare] !== king || board[rookSquare] !== rook)
        return err(`Castling right ${right} requires the king and rook on their home squares.`);
    }
  if (enPassant !== "-") {
    const file = enPassant.charCodeAt(0) - 97;
    const rank = Number(enPassant[1]);
    if ((side === "w") !== (rank === 6))
      return err("En passant square rank does not match the side to move.");
    const pawnSquare = side === "w" ? 24 + file : 32 + file;
    const originSquare = side === "w" ? 8 + file : 48 + file;
    const targetSquare = side === "w" ? 16 + file : 40 + file;
    if (
      board[pawnSquare] !== (side === "w" ? "p" : "P") ||
      board[originSquare] !== null ||
      board[targetSquare] !== null
    )
      return err("En passant square is inconsistent with the board.");
  }
  const whiteInCheck = chessKingAttacked(board, true);
  const blackInCheck = chessKingAttacked(board, false);
  if (side === "w" ? blackInCheck : whiteInCheck)
    return err("The side not to move must not be in check.");
  const chessMoves = chessLegalMoves(board, side === "w", castling, enPassant);
  const legalMoveCount = chessMoves.length;
  const sideInCheck = side === "w" ? whiteInCheck : blackInCheck;
  const pieceCounts = ["p", "n", "b", "r", "q", "k"].map((piece) => ({
    piece,
    white: count(piece.toUpperCase()),
    black: count(piece),
  }));
  return ok({
    canonical: normalizeFen(board, side, castling, enPassant, halfmove, fullmove),
    sideToMove: side === "w" ? "white" : "black",
    castling,
    enPassant,
    halfmoveClock: Number(halfmove),
    fullmoveNumber: Number(fullmove),
    pieceCounts,
    materialWhite: pieceCounts.reduce(
      (acc, { piece, white }) => acc + white * (CHESS_VALUES[piece] ?? 0),
      0,
    ),
    materialBlack: pieceCounts.reduce(
      (acc, { piece, black }) => acc + black * (CHESS_VALUES[piece] ?? 0),
      0,
    ),
    materialBalance: pieceCounts.reduce(
      (acc, { piece, white, black }) => acc + (white - black) * (CHESS_VALUES[piece] ?? 0),
      0,
    ),
    whiteKingInCheck: whiteInCheck,
    blackKingInCheck: blackInCheck,
    legalMoveCount,
    legalMoves: chessMoves.map(chessMoveNotation).toSorted(),
    legalMoveSuccessors: chessMoves
      .map((move) => ({
        move: chessMoveNotation(move),
        canonical: chessSuccessorFen(board, move, side, castling, halfmove, fullmove),
      }))
      .toSorted((a, b) => (a.move < b.move ? -1 : 1)),
    boardDiagram: chessDiagram(board),
    status:
      legalMoveCount === 0
        ? sideInCheck
          ? "checkmate"
          : "stalemate"
        : sideInCheck
          ? "check"
          : "normal",
    zobristHash: chessZobrist(board, side, castling, enPassant),
    attackedSquaresWhite: chessAttackedCount(board, true),
    attackedSquaresBlack: chessAttackedCount(board, false),
    hangingWhite: chessHanging(board, true),
    hangingBlack: chessHanging(board, false),
    pawnStructure: {
      white: chessPawnStructure(board, true),
      black: chessPawnStructure(board, false),
    },
    bishopPairWhite: count("B") >= 2,
    bishopPairBlack: count("b") >= 2,
    openFiles: chessOpenFiles(board, null),
    halfOpenFilesWhite: chessOpenFiles(board, true),
    halfOpenFilesBlack: chessOpenFiles(board, false),
    insufficientMaterial: chessInsufficientMaterial(board),
    moveKinds: {
      captures: chessMoves.filter(
        (move) => board[move.to] !== null || move.enPassantCapture === true,
      ).length,
      checks: chessMoves.filter((move) =>
        chessKingAttacked(chessApplyBoard(board, move, side === "w"), side !== "w"),
      ).length,
      promotions: chessMoves.filter((move) => move.promotion !== undefined).length,
      castling: chessMoves.filter((move) => move.castle !== undefined).length,
    },
    checkingMoves: chessMoves
      .filter((move) => chessKingAttacked(chessApplyBoard(board, move, side === "w"), side !== "w"))
      .map(chessMoveNotation)
      .toSorted(),
    capturingMoves: chessMoves
      .filter((move) => board[move.to] !== null || move.enPassantCapture === true)
      .map(chessMoveNotation)
      .toSorted(),
    symmetry: {
      fileMirror: board.every((piece, i) => {
        const x = i % 8;
        const y = Math.floor(i / 8);
        return piece === board[y * 8 + (7 - x)];
      }),
      rotationColorSwap: board.every((piece, i) => {
        const opposite = board[63 - i];
        if (piece === null || opposite === null || opposite === undefined)
          return piece === (opposite ?? null);
        return piece.toLowerCase() === opposite.toLowerCase() && piece !== opposite;
      }),
    },
  });
}

/**
 * Canonical FEN: maximal empty-run digits, castling in KQkq order, en
 * passant square kept only when a pawn of the side to move can actually
 * capture en passant (the X-FEN / Lichess convention), counters as plain
 * integers without leading zeros.
 */
export function normalizeFen(
  board: ChessBoard,
  side: string,
  castling: string,
  enPassant: string,
  halfmove: string,
  fullmove: string,
): string {
  const ranks: string[] = [];
  for (let y = 0; y < 8; y += 1) {
    let rank = "";
    let empty = 0;
    for (let x = 0; x < 8; x += 1) {
      const piece = board[y * 8 + x];
      if (piece === null || piece === undefined) empty += 1;
      else {
        if (empty > 0) rank += String(empty);
        empty = 0;
        rank += piece;
      }
    }
    if (empty > 0) rank += String(empty);
    ranks.push(rank);
  }
  const castlingNormalized =
    castling === "-" ? "-" : [..."KQkq"].filter((c) => castling.includes(c)).join("") || "-";
  let enPassantNormalized = "-";
  if (enPassant !== "-") {
    const file = enPassant.charCodeAt(0) - 97;
    const pawnRank = side === "w" ? 3 : 4;
    const pawn = side === "w" ? "P" : "p";
    const capturable = [file - 1, file + 1].some(
      (x) => x >= 0 && x <= 7 && board[pawnRank * 8 + x] === pawn,
    );
    if (capturable) enPassantNormalized = enPassant;
  }
  return [
    ranks.join("/"),
    side,
    castlingNormalized,
    enPassantNormalized,
    String(Number(halfmove)),
    String(Number(fullmove)),
  ].join(" ");
}

function chessKingAttacked(board: ChessBoard, white: boolean): boolean {
  const king = board.indexOf(white ? "K" : "k");
  return chessSquareAttacked(board, king % 8, Math.floor(king / 8), !white);
}

function chessSquareAttacked(board: ChessBoard, x: number, y: number, byWhite: boolean): boolean {
  const at = (cx: number, cy: number): string | null =>
    cx < 0 || cx > 7 || cy < 0 || cy > 7 ? null : (board[cy * 8 + cx] ?? null);
  const is = (p: string | null, kinds: string): boolean =>
    p !== null &&
    (byWhite ? p === p.toUpperCase() : p === p.toLowerCase()) &&
    kinds.includes(p.toLowerCase());
  const pawnY = byWhite ? y + 1 : y - 1;
  if (is(at(x - 1, pawnY), "p") || is(at(x + 1, pawnY), "p")) return true;
  for (const [dx, dy] of [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ] as const)
    if (is(at(x + dx, y + dy), "n")) return true;
  for (let dx = -1; dx <= 1; dx += 1)
    for (let dy = -1; dy <= 1; dy += 1)
      if ((dx !== 0 || dy !== 0) && is(at(x + dx, y + dy), "k")) return true;
  const rays: readonly (readonly [number, number, string])[] = [
    [1, 0, "rq"],
    [-1, 0, "rq"],
    [0, 1, "rq"],
    [0, -1, "rq"],
    [1, 1, "bq"],
    [1, -1, "bq"],
    [-1, 1, "bq"],
    [-1, -1, "bq"],
  ];
  for (const [dx, dy, kinds] of rays) {
    let cx = x + dx;
    let cy = y + dy;
    while (cx >= 0 && cx <= 7 && cy >= 0 && cy <= 7) {
      const p = at(cx, cy);
      if (p !== null) {
        if (is(p, kinds)) return true;
        break;
      }
      cx += dx;
      cy += dy;
    }
  }
  return false;
}

interface ChessMove {
  readonly from: number;
  readonly to: number;
  readonly promotion?: string;
  readonly enPassantCapture?: boolean;
  readonly castle?: "K" | "Q" | "k" | "q";
}

function chessLegalMoves(
  board: ChessBoard,
  white: boolean,
  castling: string,
  enPassant: string,
): ChessMove[] {
  const moves: ChessMove[] = [];
  const own = (p: string | null): boolean =>
    p !== null && (white ? p === p.toUpperCase() : p === p.toLowerCase());
  const enemy = (p: string | null): boolean => p !== null && !own(p);
  for (let from = 0; from < 64; from += 1) {
    const piece = board[from] ?? null;
    if (!own(piece)) continue;
    const x = from % 8;
    const y = Math.floor(from / 8);
    const kind = piece!.toLowerCase();
    const push = (to: number, extra?: Partial<ChessMove>) => moves.push({ from, to, ...extra });
    if (kind === "p") {
      const dy = white ? -1 : 1;
      const startRank = white ? 6 : 1;
      const promotionRank = white ? 0 : 7;
      const forward = from + dy * 8;
      if (board[forward] === null) {
        if (Math.floor(forward / 8) === promotionRank)
          for (const promotion of ["q", "r", "b", "n"]) push(forward, { promotion });
        else {
          push(forward);
          const double = from + dy * 16;
          if (y === startRank && board[double] === null) push(double);
        }
      }
      for (const dx of [-1, 1]) {
        const cx = x + dx;
        const cy = y + dy;
        if (cx < 0 || cx > 7 || cy < 0 || cy > 7) continue;
        const to = cy * 8 + cx;
        const target = board[to] ?? null;
        if (enemy(target) && target!.toLowerCase() !== "k") {
          if (cy === promotionRank)
            for (const promotion of ["q", "r", "b", "n"]) push(to, { promotion });
          else push(to);
        } else if (
          target === null &&
          enPassant !== "-" &&
          cx === enPassant.charCodeAt(0) - 97 &&
          cy === (white ? 2 : 5)
        ) {
          push(to, { enPassantCapture: true });
        }
      }
    } else if (kind === "n" || kind === "k") {
      const deltas: readonly (readonly [number, number])[] =
        kind === "n"
          ? [
              [1, 2],
              [2, 1],
              [-1, 2],
              [-2, 1],
              [1, -2],
              [2, -1],
              [-1, -2],
              [-2, -1],
            ]
          : [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ];
      for (const [dx, dy] of deltas) {
        const cx = x + dx;
        const cy = y + dy;
        if (cx < 0 || cx > 7 || cy < 0 || cy > 7) continue;
        const target = board[cy * 8 + cx] ?? null;
        if (!own(target) && target?.toLowerCase() !== "k") push(cy * 8 + cx);
      }
    } else {
      const rays: readonly (readonly [number, number])[] =
        kind === "b"
          ? [
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ]
          : kind === "r"
            ? [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ]
            : [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
                [1, 1],
                [1, -1],
                [-1, 1],
                [-1, -1],
              ];
      for (const [dx, dy] of rays) {
        let cx = x + dx;
        let cy = y + dy;
        while (cx >= 0 && cx <= 7 && cy >= 0 && cy <= 7) {
          const target = board[cy * 8 + cx] ?? null;
          if (own(target)) break;
          if (target?.toLowerCase() !== "k") push(cy * 8 + cx);
          if (target !== null) break;
          cx += dx;
          cy += dy;
        }
      }
    }
  }
  // Castling: rights, empty transit, and no attacked transit squares.
  const castleSpecs = white
    ? [
        { right: "K" as const, kingFrom: 60, kingTo: 62, empty: [61, 62], transit: [60, 61, 62] },
        {
          right: "Q" as const,
          kingFrom: 60,
          kingTo: 58,
          empty: [57, 58, 59],
          transit: [60, 59, 58],
        },
      ]
    : [
        { right: "k" as const, kingFrom: 4, kingTo: 6, empty: [5, 6], transit: [4, 5, 6] },
        { right: "q" as const, kingFrom: 4, kingTo: 2, empty: [1, 2, 3], transit: [4, 3, 2] },
      ];
  for (const spec of castleSpecs) {
    if (!castling.includes(spec.right)) continue;
    if (spec.empty.some((sq) => board[sq] !== null)) continue;
    if (spec.transit.some((sq) => chessSquareAttacked(board, sq % 8, Math.floor(sq / 8), !white)))
      continue;
    moves.push({ from: spec.kingFrom, to: spec.kingTo, castle: spec.right });
  }
  return moves.filter((move) => {
    const next = [...board];
    const piece = next[move.from]!;
    next[move.from] = null;
    if (move.enPassantCapture) next[move.to + (white ? 8 : -8)] = null;
    next[move.to] = move.promotion
      ? white
        ? move.promotion.toUpperCase()
        : move.promotion
      : piece;
    if (move.castle) {
      const rookMoves: Readonly<Record<string, readonly [number, number]>> = {
        K: [63, 61],
        Q: [56, 59],
        k: [7, 5],
        q: [0, 3],
      };
      const [rookFrom, rookTo] = rookMoves[move.castle]!;
      next[rookTo] = next[rookFrom] ?? null;
      next[rookFrom] = null;
    }
    return !chessKingAttacked(next, white);
  });
}

/** UCI notation, e.g. e2e4, e7e8q, e1g1 for castling. */
function chessSquare(index: number): string {
  return `${"abcdefgh"[index % 8]}${8 - Math.floor(index / 8)}`;
}

function chessMoveNotation(move: ChessMove): string {
  return `${chessSquare(move.from)}${chessSquare(move.to)}${move.promotion ?? ""}`;
}

const CHESS_GLYPHS: Readonly<Record<string, string>> = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

function chessDiagram(board: ChessBoard): string {
  const rows: string[] = [];
  for (let y = 0; y < 8; y += 1) {
    let row = `${8 - y} `;
    for (let x = 0; x < 8; x += 1) {
      const piece = board[y * 8 + x] ?? null;
      row += piece === null ? "·" : (CHESS_GLYPHS[piece] ?? piece);
    }
    rows.push(row);
  }
  rows.push("  abcdefgh");
  return rows.join("\n");
}

const MASK64 = (1n << 64n) - 1n;

/** splitmix64 stream from a fixed seed: deterministic Zobrist keys. */
function splitmix64(seed: bigint): () => bigint {
  let state = seed & MASK64;
  return () => {
    state = (state + 0x9e3779b97f4a7c15n) & MASK64;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64;
    return (z ^ (z >> 31n)) & MASK64;
  };
}

function hashHex(hash: bigint): string {
  return hash.toString(16).padStart(16, "0");
}

const CHESS_PIECES = "PNBRQKpnbrqk";

function chessZobrist(
  board: ChessBoard,
  side: string,
  castling: string,
  enPassant: string,
): string {
  const next = splitmix64(0x646174612d636865n); // "data-che"
  const pieceSquare = Array.from({ length: 12 * 64 }, () => next());
  const sideKey = next();
  const castlingKeys = Array.from({ length: 4 }, () => next());
  const enPassantKeys = Array.from({ length: 8 }, () => next());
  let hash = 0n;
  board.forEach((piece, square) => {
    if (piece === null || piece === undefined) return;
    hash ^= pieceSquare[CHESS_PIECES.indexOf(piece) * 64 + square]!;
  });
  if (side === "b") hash ^= sideKey;
  "KQkq".split("").forEach((right, i) => {
    if (castling.includes(right)) hash ^= castlingKeys[i]!;
  });
  if (enPassant !== "-") hash ^= enPassantKeys[enPassant.charCodeAt(0) - 97]!;
  return hashHex(hash);
}

/** Canonical FEN after a legal chess move (castling, en passant, clocks). */
function chessSuccessorFen(
  board: ChessBoard,
  move: ChessMove,
  side: string,
  castling: string,
  halfmove: string,
  fullmove: string,
): string {
  const next = [...board];
  const piece = next[move.from]!;
  const captured = move.enPassantCapture ? next[move.to + (side === "w" ? 8 : -8)] : next[move.to];
  next[move.from] = null;
  if (move.enPassantCapture) next[move.to + (side === "w" ? 8 : -8)] = null;
  next[move.to] =
    move.promotion === undefined
      ? piece
      : side === "w"
        ? move.promotion.toUpperCase()
        : move.promotion;
  if (move.castle !== undefined) {
    const rookMoves: Record<string, readonly [number, number]> = {
      K: [63, 61],
      Q: [56, 59],
      k: [7, 5],
      q: [0, 3],
    };
    const [rookFrom, rookTo] = rookMoves[move.castle]!;
    next[rookTo] = next[rookFrom] ?? null;
    next[rookFrom] = null;
  }
  let rights = castling === "-" ? "" : castling;
  if (piece === "K") rights = rights.replace("K", "").replace("Q", "");
  if (piece === "k") rights = rights.replace("k", "").replace("q", "");
  const rookHomes: Record<number, string> = { 63: "K", 56: "Q", 7: "k", 0: "q" };
  for (const square of [move.from, move.to]) {
    const right = rookHomes[square];
    if (right !== undefined) rights = rights.replace(right, "");
  }
  const isDoublePush = piece.toLowerCase() === "p" && Math.abs(move.to - move.from) === 16;
  const enPassant = isDoublePush ? chessSquare((move.from + move.to) / 2) : "-";
  const half = piece.toLowerCase() === "p" || captured !== null ? 0 : Number(halfmove) + 1;
  const full = side === "b" ? Number(fullmove) + 1 : Number(fullmove);
  return normalizeFen(
    next,
    side === "w" ? "b" : "w",
    rights === "" ? "-" : rights,
    enPassant,
    String(half),
    String(full),
  );
}

function chessAttackedCount(board: ChessBoard, byWhite: boolean): number {
  let total = 0;
  for (let y = 0; y < 8; y += 1)
    for (let x = 0; x < 8; x += 1) if (chessSquareAttacked(board, x, y, byWhite)) total += 1;
  return total;
}

function chessSquareName(index: number): string {
  return `${"abcdefgh"[index % 8]}${8 - Math.floor(index / 8)}`;
}

function chessHanging(board: ChessBoard, white: boolean): string[] {
  const hanging: string[] = [];
  board.forEach((piece, i) => {
    if (piece === null || piece.toLowerCase() === "k") return;
    if (white ? piece !== piece.toUpperCase() : piece !== piece.toLowerCase()) return;
    const x = i % 8;
    const y = Math.floor(i / 8);
    if (chessSquareAttacked(board, x, y, !white) && !chessSquareAttacked(board, x, y, white))
      hanging.push(`${piece}${chessSquareName(i)}`);
  });
  return hanging;
}

function chessPawnStructure(
  board: ChessBoard,
  white: boolean,
): { doubled: number; isolated: number; passed: number } {
  const pawn = white ? "P" : "p";
  const enemy = white ? "p" : "P";
  const files: number[][] = Array.from({ length: 8 }, () => []);
  board.forEach((piece, i) => {
    if (piece === pawn) files[i % 8]!.push(Math.floor(i / 8));
  });
  let doubled = 0;
  let isolated = 0;
  let passed = 0;
  files.forEach((ranks, x) => {
    if (ranks.length > 1) doubled += ranks.length - 1;
    const neighborPawns = (x > 0 ? files[x - 1]!.length : 0) + (x < 7 ? files[x + 1]!.length : 0);
    if (ranks.length > 0 && neighborPawns === 0) isolated += ranks.length;
    for (const y of ranks) {
      let blocked = false;
      board.forEach((piece, i) => {
        if (piece !== enemy) return;
        const ex = i % 8;
        const ey = Math.floor(i / 8);
        if (Math.abs(ex - x) <= 1 && (white ? ey < y : ey > y)) blocked = true;
      });
      if (!blocked) passed += 1;
    }
  });
  return { doubled, isolated, passed };
}

/** white=true: files with no white pawn but a black pawn; null: open files. */
function chessOpenFiles(board: ChessBoard, white: boolean | null): string {
  let out = "";
  for (let x = 0; x < 8; x += 1) {
    let whitePawns = 0;
    let blackPawns = 0;
    for (let y = 0; y < 8; y += 1) {
      const piece = board[y * 8 + x];
      if (piece === "P") whitePawns += 1;
      if (piece === "p") blackPawns += 1;
    }
    const include =
      white === null
        ? whitePawns === 0 && blackPawns === 0
        : white
          ? whitePawns === 0 && blackPawns > 0
          : blackPawns === 0 && whitePawns > 0;
    if (include) out += "abcdefgh"[x];
  }
  return out === "" ? "none" : out;
}

function chessInsufficientMaterial(board: ChessBoard): boolean {
  const pieces = board
    .map((piece, i) => ({ piece, i }))
    .filter((entry) => entry.piece !== null && entry.piece.toLowerCase() !== "k");
  if (pieces.length === 0) return true;
  if (pieces.length === 1) return ["b", "n"].includes(pieces[0]!.piece!.toLowerCase());
  if (pieces.length === 2) {
    const [a, b] = pieces as [{ piece: string; i: number }, { piece: string; i: number }];
    if (a.piece.toLowerCase() !== "b" || b.piece.toLowerCase() !== "b") return false;
    if (a.piece === b.piece) return false;
    return ((a.i % 8) + Math.floor(a.i / 8)) % 2 === ((b.i % 8) + Math.floor(b.i / 8)) % 2;
  }
  return false;
}

function chessApplyBoard(board: ChessBoard, move: ChessMove, white: boolean): ChessBoard {
  const next = [...board];
  const piece = next[move.from]!;
  next[move.from] = null;
  if (move.enPassantCapture) next[move.to + (white ? 8 : -8)] = null;
  next[move.to] =
    move.promotion === undefined ? piece : white ? move.promotion.toUpperCase() : move.promotion;
  if (move.castle !== undefined) {
    const rookMoves: Record<string, readonly [number, number]> = {
      K: [63, 61],
      Q: [56, 59],
      k: [7, 5],
      q: [0, 3],
    };
    const [rookFrom, rookTo] = rookMoves[move.castle]!;
    next[rookTo] = next[rookFrom] ?? null;
    next[rookFrom] = null;
  }
  return next;
}
