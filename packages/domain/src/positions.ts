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

export interface ShogiData {
  readonly canonical: string;
  readonly sideToMove: "sente" | "gote";
  readonly moveNumber: number;
  readonly hands: string;
  readonly pieceCounts: readonly {
    readonly piece: string;
    readonly sente: number;
    readonly gote: number;
  }[];
  readonly promotedOnBoard: number;
  /**
   * Material scores including hands: pawn 1, lance 3, knight 3, silver 5,
   * gold 6, bishop 8, rook 10; promoted pawn/lance/knight/silver count as
   * gold, promoted bishop 12, promoted rook 14.
   */
  readonly materialSente: number;
  readonly materialGote: number;
  /** materialSente - materialGote. */
  readonly materialBalance: number;
  readonly senteKingInCheck: boolean;
  readonly goteKingInCheck: boolean;
  readonly legalMoveCount: number;
  readonly legalMoves: readonly string[];
  /** Each legal move with the canonical SFEN of the resulting position. */
  readonly legalMoveSuccessors: readonly {
    readonly move: string;
    readonly canonical: string;
    /** Japanese notation, e.g. ７六歩, ２二角成, ５五角打. */
    readonly japanese: string;
  }[];
  readonly boardDiagram: string;
  readonly status: "normal" | "check" | "checkmate";
  /** Board+hands symmetry under 180-degree rotation with sides swapped. */
  readonly rotationSymmetric: boolean;
  /**
   * Deterministic 64-bit Zobrist-style hash (hex) of board, hands, and
   * side to move; the move number is excluded so transpositions match.
   */
  readonly positionHash: string;
  /** How the position was given: SFEN, USI kifu, or Japanese kifu. */
  readonly inputKind: "sfen" | "usi-kifu" | "japanese-kifu";
  /** Moves applied from the initial position (0 for SFEN input). */
  readonly movesApplied: number;
  /**
   * Canonical USI kifu when given as kifu, else null. Moves are joined
   * with "_" (promotion "+" lengthens a move, so a separator is needed
   * for readability; "+" itself percent-encodes in canonical URLs).
   */
  readonly kifu: string | null;
  /**
   * Canonical Japanese kifu when given as kifu, else null: no separator,
   * halfwidth file digits, ☗ (U+2617) / ☖ (U+2616) before each move,
   * e.g. ☗7六歩☖3四歩☗2二角成☖同銀. The side markers delimit moves.
   */
  readonly kifuJapanese: string | null;
  /** Squares attacked by each side (drops not counted). */
  readonly attackedSquaresSente: number;
  readonly attackedSquaresGote: number;
  /**
   * Entering-king declaration points: pieces in the opponent camp plus
   * hand pieces, rook/bishop 5, others 1 (king excluded). Sente needs 28,
   * gote 27 under the 27-point rule.
   */
  readonly declarationPointsSente: number;
  readonly declarationPointsGote: number;
  /** Whether each king stands in the opponent camp (entering king). */
  readonly senteKingInCamp: boolean;
  readonly goteKingInCamp: boolean;
  /** Total pieces in hand per side. */
  readonly handCountSente: number;
  readonly handCountGote: number;
  /** Legal move counts by kind. */
  readonly moveKinds: {
    readonly captures: number;
    readonly checks: number;
    readonly promotions: number;
    readonly drops: number;
  };
  /** Legal moves giving check / capturing, in USI notation. */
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
      .filter((move) =>
        chessKingAttacked(chessApplyBoard(board, move, side === "w"), side !== "w"),
      )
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

const SHOGI_PIECES = "PLNSGBRK";
const SHOGI_TOTALS: Readonly<Record<string, number>> = {
  P: 18,
  L: 4,
  N: 4,
  S: 4,
  G: 4,
  B: 2,
  R: 2,
  K: 2,
};

const SHOGI_VALUES: Readonly<Record<string, number>> = {
  P: 1,
  L: 3,
  N: 3,
  S: 5,
  G: 6,
  B: 8,
  R: 10,
  K: 0,
};
const SHOGI_PROMOTED_VALUES: Readonly<Record<string, number>> = {
  P: 6,
  L: 6,
  N: 6,
  S: 6,
  B: 12,
  R: 14,
};

function shogiPieceValue(type: string, promoted: boolean): number {
  if (promoted) return SHOGI_PROMOTED_VALUES[type] ?? SHOGI_VALUES[type] ?? 0;
  return SHOGI_VALUES[type] ?? 0;
}

interface ShogiPiece {
  readonly type: string;
  readonly promoted: boolean;
  readonly sente: boolean;
}
type ShogiBoard = (ShogiPiece | null)[];

const SHOGI_INITIAL_SFEN = "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1";

/**
 * One window for shogi positions: an SFEN, or a kifu from the initial
 * position. Canonical kifu is halfwidth USI moves ("7g7f 3c3d"); Japanese
 * kifu notation ("▲７六歩 △３四歩", "同歩", "２二角成", "５五角打") is
 * accepted in the same window. Only the resulting position is reported.
 */
export function parseShogi(input: string): Result<ShogiData> {
  const trimmed = input.trim();
  // USI kifu may use "/" between moves as input; it is told apart from
  // SFEN because every slash-separated token is a USI move,
  // while an SFEN has space-separated fields (turn, hands, move number).
  if (isUsiKifuText(trimmed)) return parseShogiKifu(trimmed);
  if (trimmed.includes("/")) return parseSfen(trimmed);
  return parseShogiKifu(trimmed);
}

const USI_MOVE_PATTERN = /^(?:[1-9][a-i][1-9][a-i]\+?|[PLNSGBR]\*[1-9][a-i])$/;

function isUsiKifuText(input: string): boolean {
  const tokens = input.split(/[\s/_]+/).filter((token) => token !== "");
  return tokens.length > 0 && tokens.every((token) => USI_MOVE_PATTERN.test(token));
}

function parseSfen(input: string): Result<ShogiData> {
  const fields = input.trim().split(/\s+/);
  if (fields.length !== 4)
    return err("Expected an SFEN with four fields (board, turn, hands, move number).");
  const [boardField, turn, hands, moveNumber] = fields as [string, string, string, string];
  const ranks = boardField.split("/");
  if (ranks.length !== 9) return err("SFEN board must have nine ranks.");
  const board: ShogiBoard = Array<ShogiPiece | null>(81).fill(null);
  let promotedOnBoard = 0;
  for (let y = 0; y < 9; y += 1) {
    let x = 0;
    let promoted = false;
    for (const ch of ranks[y]!) {
      if (/[1-9]/.test(ch)) {
        x += Number(ch);
        promoted = false;
      } else if (ch === "+") {
        if (promoted) return err("Invalid SFEN promotion marker.");
        promoted = true;
      } else if (/[A-Za-z]/.test(ch) && SHOGI_PIECES.includes(ch.toUpperCase())) {
        if (x > 8) return err("Each SFEN rank must total nine squares.");
        if (promoted && (ch.toUpperCase() === "G" || ch.toUpperCase() === "K"))
          return err("Gold and king cannot be promoted in SFEN.");
        if (promoted) promotedOnBoard += 1;
        board[y * 9 + x] = {
          type: ch.toUpperCase(),
          promoted,
          sente: ch === ch.toUpperCase(),
        };
        x += 1;
        promoted = false;
      } else return err(`Invalid SFEN board character: ${ch}`);
    }
    if (x !== 9 || promoted) return err("Each SFEN rank must total nine squares.");
  }
  if (turn !== "b" && turn !== "w") return err("SFEN turn must be b (sente) or w (gote).");
  const handCounts = new Map<string, { sente: number; gote: number }>();
  const bumpHand = (piece: string, sente: boolean, n: number) => {
    const entry = handCounts.get(piece) ?? { sente: 0, gote: 0 };
    if (sente) entry.sente += n;
    else entry.gote += n;
    handCounts.set(piece, entry);
  };
  if (hands !== "-") {
    let count = "";
    for (const ch of hands) {
      if (/\d/.test(ch)) count += ch;
      else if (
        SHOGI_PIECES.includes(ch.toUpperCase()) &&
        ch.toUpperCase() !== "K" &&
        /[A-Za-z]/.test(ch)
      ) {
        bumpHand(ch.toUpperCase(), ch === ch.toUpperCase(), count === "" ? 1 : Number(count));
        count = "";
      } else return err(`Invalid SFEN hand character: ${ch}`);
    }
    if (count !== "") return err("SFEN hand count must be followed by a piece.");
  }
  if (!/^[1-9]\d*$/.test(moveNumber)) return err("SFEN move number must be a positive integer.");
  const pieceCounts = [...SHOGI_PIECES].map((piece) => ({
    piece,
    sente:
      board.filter((p) => p?.type === piece && p.sente).length +
      (handCounts.get(piece)?.sente ?? 0),
    gote:
      board.filter((p) => p?.type === piece && !p.sente).length +
      (handCounts.get(piece)?.gote ?? 0),
  }));
  for (const { piece, sente, gote } of pieceCounts)
    if (sente + gote > (SHOGI_TOTALS[piece] ?? 0)) return err(`Too many ${piece} pieces in total.`);
  const kings = pieceCounts.find((p) => p.piece === "K")!;
  if (kings.sente !== 1 || kings.gote !== 1)
    return err("Position must contain exactly one king per side.");
  // Nifu and dead pieces.
  for (let x = 0; x < 9; x += 1) {
    for (const sente of [true, false]) {
      const pawns = board.filter(
        (p, i) => i % 9 === x && p?.type === "P" && !p.promoted && p.sente === sente,
      ).length;
      if (pawns > 1) return err("Two unpromoted pawns on one file (nifu) are illegal.");
    }
  }
  for (let i = 0; i < 81; i += 1) {
    const piece = board[i];
    if (!piece || piece.promoted) continue;
    const y = Math.floor(i / 9);
    const lastRank = piece.sente ? 0 : 8;
    const secondRank = piece.sente ? 1 : 7;
    if ((piece.type === "P" || piece.type === "L") && y === lastRank)
      return err("An unpromoted pawn or lance must not stand on the last rank.");
    if (piece.type === "N" && (y === lastRank || y === secondRank))
      return err("An unpromoted knight must not stand on the last two ranks.");
  }
  const senteToMove = turn === "b";
  const senteInCheck = shogiKingAttacked(board, true);
  const goteInCheck = shogiKingAttacked(board, false);
  if (senteToMove ? goteInCheck : senteInCheck)
    return err("The side not to move must not be in check.");
  const handMap = new Map<string, number>();
  for (const [piece, counts] of handCounts) {
    if (counts.sente > 0) handMap.set(`b${piece}`, counts.sente);
    if (counts.gote > 0) handMap.set(`w${piece}`, counts.gote);
  }
  const shogiMoves = shogiLegalMoves(board, handMap, senteToMove, true);
  const legalMoveCount = shogiMoves.length;
  const sideInCheck = senteToMove ? senteInCheck : goteInCheck;
  let materialSente = 0;
  let materialGote = 0;
  for (const piece of board) {
    if (piece === null) continue;
    const value = shogiPieceValue(piece.type, piece.promoted);
    if (piece.sente) materialSente += value;
    else materialGote += value;
  }
  for (const [piece, counts] of handCounts) {
    materialSente += counts.sente * shogiPieceValue(piece, false);
    materialGote += counts.gote * shogiPieceValue(piece, false);
  }
  return ok({
    canonical: normalizeSfen(board, turn, handCounts, moveNumber),
    sideToMove: senteToMove ? "sente" : "gote",
    moveNumber: Number(moveNumber),
    hands,
    pieceCounts,
    promotedOnBoard,
    materialSente,
    materialGote,
    materialBalance: materialSente - materialGote,
    senteKingInCheck: senteInCheck,
    goteKingInCheck: goteInCheck,
    legalMoveCount,
    legalMoves: shogiMoves.map((move) => move.notation).toSorted(),
    legalMoveSuccessors: shogiMoves
      .map((move) => ({
        move: move.notation,
        japanese: shogiJapaneseNotation(move),
        canonical: normalizeSfen(
          move.board,
          senteToMove ? "w" : "b",
          handCountsFromMap(move.hands),
          String(Number(moveNumber) + 1),
        ),
      }))
      .toSorted((a, b) => (a.move < b.move ? -1 : 1)),
    boardDiagram: shogiDiagram(board, handCounts, Number(moveNumber)),
    status: legalMoveCount === 0 ? "checkmate" : sideInCheck ? "check" : "normal",
    positionHash: shogiHash(board, handCounts, senteToMove),
    inputKind: "sfen",
    movesApplied: 0,
    kifu: null,
    kifuJapanese: null,
    attackedSquaresSente: shogiAttackedCount(board, true),
    attackedSquaresGote: shogiAttackedCount(board, false),
    declarationPointsSente: shogiDeclarationPoints(board, handCounts, true),
    declarationPointsGote: shogiDeclarationPoints(board, handCounts, false),
    senteKingInCamp: shogiKingInCamp(board, true),
    goteKingInCamp: shogiKingInCamp(board, false),
    handCountSente: [...handCounts.values()].reduce((acc, c) => acc + c.sente, 0),
    handCountGote: [...handCounts.values()].reduce((acc, c) => acc + c.gote, 0),
    moveKinds: {
      captures: shogiMoves.filter((move) => !move.drop && board[move.to] !== null).length,
      checks: shogiMoves.filter((move) => shogiKingAttacked(move.board, !senteToMove)).length,
      promotions: shogiMoves.filter((move) => move.promote).length,
      drops: shogiMoves.filter((move) => move.drop).length,
    },
    checkingMoves: shogiMoves
      .filter((move) => shogiKingAttacked(move.board, !senteToMove))
      .map((move) => move.notation)
      .toSorted(),
    capturingMoves: shogiMoves
      .filter((move) => !move.drop && board[move.to] !== null)
      .map((move) => move.notation)
      .toSorted(),
    rotationSymmetric:
      board.every((piece, i) => {
        const opposite = board[80 - i];
        if (piece === null || opposite === null || opposite === undefined)
          return piece === (opposite ?? null);
        return (
          piece.type === opposite.type &&
          piece.promoted === opposite.promoted &&
          piece.sente !== opposite.sente
        );
      }) && [...handCounts.values()].every((counts) => counts.sente === counts.gote),
  });
}

/**
 * Canonical SFEN: maximal empty-run digits, hands in RBGSNLP order with
 * sente (uppercase) before gote (lowercase), counts omitted when 1, and
 * "-" for empty hands.
 */
export function normalizeSfen(
  board: ShogiBoard,
  turn: string,
  handCounts: ReadonlyMap<string, { sente: number; gote: number }>,
  moveNumber: string,
): string {
  const ranks: string[] = [];
  for (let y = 0; y < 9; y += 1) {
    let rank = "";
    let empty = 0;
    for (let x = 0; x < 9; x += 1) {
      const piece = board[y * 9 + x];
      if (piece === null || piece === undefined) empty += 1;
      else {
        if (empty > 0) rank += String(empty);
        empty = 0;
        rank += `${piece.promoted ? "+" : ""}${piece.sente ? piece.type : piece.type.toLowerCase()}`;
      }
    }
    if (empty > 0) rank += String(empty);
    ranks.push(rank);
  }
  let hands = "";
  for (const sente of [true, false])
    for (const piece of "RBGSNLP") {
      const counts = handCounts.get(piece);
      const n = counts === undefined ? 0 : sente ? counts.sente : counts.gote;
      if (n > 0) hands += `${n > 1 ? n : ""}${sente ? piece : piece.toLowerCase()}`;
    }
  return [ranks.join("/"), turn, hands === "" ? "-" : hands, String(Number(moveNumber))].join(" ");
}

function shogiMovesFor(piece: ShogiPiece): {
  steps: readonly (readonly [number, number])[];
  slides: readonly (readonly [number, number])[];
} {
  const forward = piece.sente ? -1 : 1;
  const goldSteps: readonly (readonly [number, number])[] = [
    [0, forward],
    [-1, forward],
    [1, forward],
    [-1, 0],
    [1, 0],
    [0, -forward],
  ];
  if (piece.promoted && "PLNS".includes(piece.type)) return { steps: goldSteps, slides: [] };
  switch (piece.type) {
    case "P":
      return { steps: [[0, forward]], slides: [] };
    case "L":
      return { steps: [], slides: [[0, forward]] };
    case "N":
      return {
        steps: [
          [-1, 2 * forward],
          [1, 2 * forward],
        ],
        slides: [],
      };
    case "S":
      return {
        steps: [
          [0, forward],
          [-1, forward],
          [1, forward],
          [-1, -forward],
          [1, -forward],
        ],
        slides: [],
      };
    case "G":
      return { steps: goldSteps, slides: [] };
    case "K":
      return {
        steps: [
          [-1, -1],
          [0, -1],
          [1, -1],
          [-1, 0],
          [1, 0],
          [-1, 1],
          [0, 1],
          [1, 1],
        ],
        slides: [],
      };
    case "B":
      return {
        steps: piece.promoted
          ? [
              [0, -1],
              [0, 1],
              [-1, 0],
              [1, 0],
            ]
          : [],
        slides: [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ],
      };
    case "R":
      return {
        steps: piece.promoted
          ? [
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ]
          : [],
        slides: [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ],
      };
    default:
      return { steps: [], slides: [] };
  }
}

function shogiSquareAttacked(board: ShogiBoard, target: number, bySente: boolean): boolean {
  for (let from = 0; from < 81; from += 1) {
    const piece = board[from];
    if (!piece || piece.sente !== bySente) continue;
    const x = from % 9;
    const y = Math.floor(from / 9);
    const { steps, slides } = shogiMovesFor(piece);
    for (const [dx, dy] of steps)
      if (
        x + dx >= 0 &&
        x + dx <= 8 &&
        y + dy >= 0 &&
        y + dy <= 8 &&
        (y + dy) * 9 + x + dx === target
      )
        return true;
    for (const [dx, dy] of slides) {
      let cx = x + dx;
      let cy = y + dy;
      while (cx >= 0 && cx <= 8 && cy >= 0 && cy <= 8) {
        if (cy * 9 + cx === target) return true;
        if (board[cy * 9 + cx] !== null) break;
        cx += dx;
        cy += dy;
      }
    }
  }
  return false;
}

function shogiKingAttacked(board: ShogiBoard, sente: boolean): boolean {
  const king = board.findIndex((p) => p?.type === "K" && p.sente === sente);
  return shogiSquareAttacked(board, king, !sente);
}

interface ShogiMove {
  readonly board: ShogiBoard;
  readonly hands: Map<string, number>;
  readonly pawnDrop: boolean;
  readonly notation: string;
  readonly from: number | null;
  readonly to: number;
  readonly pieceType: string;
  readonly wasPromoted: boolean;
  readonly promote: boolean;
  readonly drop: boolean;
}

function shogiLegalMoves(
  board: ShogiBoard,
  hands: Map<string, number>,
  sente: boolean,
  enforceUchifuzume: boolean,
): ShogiMove[] {
  const results: ShogiMove[] = [];
  const inZone = (y: number) => (sente ? y <= 2 : y >= 6);
  const consider = (
    next: ShogiBoard,
    nextHands: Map<string, number>,
    pawnDrop: boolean,
    notation: string,
    meta: Omit<ShogiMove, "board" | "hands" | "pawnDrop" | "notation">,
  ) => {
    if (shogiKingAttacked(next, sente)) return;
    if (pawnDrop && enforceUchifuzume && shogiKingAttacked(next, !sente)) {
      // Uchifuzume: a pawn drop that checkmates is illegal.
      if (shogiLegalMoves(next, nextHands, !sente, false).length === 0) return;
    }
    results.push({ board: next, hands: nextHands, pawnDrop, notation, ...meta });
  };
  for (let from = 0; from < 81; from += 1) {
    const piece = board[from];
    if (!piece || piece.sente !== sente) continue;
    const x = from % 9;
    const y = Math.floor(from / 9);
    const { steps, slides } = shogiMovesFor(piece);
    const destinations: number[] = [];
    for (const [dx, dy] of steps) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx >= 0 && cx <= 8 && cy >= 0 && cy <= 8) destinations.push(cy * 9 + cx);
    }
    for (const [dx, dy] of slides) {
      let cx = x + dx;
      let cy = y + dy;
      while (cx >= 0 && cx <= 8 && cy >= 0 && cy <= 8) {
        destinations.push(cy * 9 + cx);
        if (board[cy * 9 + cx] !== null) break;
        cx += dx;
        cy += dy;
      }
    }
    for (const to of destinations) {
      const target = board[to];
      if (target && (target.sente === sente || target.type === "K")) continue;
      const toY = Math.floor(to / 9);
      const canPromote =
        !piece.promoted && "PLNSBR".includes(piece.type) && (inZone(y) || inZone(toY));
      const mustPromote =
        !piece.promoted &&
        (((piece.type === "P" || piece.type === "L") && toY === (sente ? 0 : 8)) ||
          (piece.type === "N" && (sente ? toY <= 1 : toY >= 7)));
      for (const promote of mustPromote ? [true] : canPromote ? [false, true] : [false]) {
        const next = [...board];
        next[from] = null;
        next[to] = { ...piece, promoted: piece.promoted || promote };
        const nextHands = new Map(hands);
        if (target) {
          const key = `${sente ? "b" : "w"}${target.type}`;
          nextHands.set(key, (nextHands.get(key) ?? 0) + 1);
        }
        consider(
          next,
          nextHands,
          false,
          `${shogiSquare(from)}${shogiSquare(to)}${promote ? "+" : ""}`,
          {
            from,
            to,
            pieceType: piece.type,
            wasPromoted: piece.promoted,
            promote,
            drop: false,
          },
        );
      }
    }
  }
  // Drops.
  for (const type of "PLNSGBR") {
    const key = `${sente ? "b" : "w"}${type}`;
    if ((hands.get(key) ?? 0) === 0) continue;
    for (let to = 0; to < 81; to += 1) {
      if (board[to] !== null) continue;
      const x = to % 9;
      const y = Math.floor(to / 9);
      if ((type === "P" || type === "L") && y === (sente ? 0 : 8)) continue;
      if (type === "N" && (sente ? y <= 1 : y >= 7)) continue;
      if (
        type === "P" &&
        board.some((p, i) => i % 9 === x && p?.type === "P" && !p.promoted && p.sente === sente)
      )
        continue;
      const next = [...board];
      next[to] = { type, promoted: false, sente };
      const nextHands = new Map(hands);
      nextHands.set(key, (nextHands.get(key) ?? 0) - 1);
      consider(next, nextHands, type === "P", `${type}*${shogiSquare(to)}`, {
        from: null,
        to,
        pieceType: type,
        wasPromoted: false,
        promote: false,
        drop: true,
      });
    }
  }
  return results;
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

/** USI square: file 9-1 left to right, rank a-i top to bottom. */
function shogiSquare(index: number): string {
  return `${9 - (index % 9)}${"abcdefghi"[Math.floor(index / 9)]}`;
}

const SHOGI_GLYPHS: Readonly<Record<string, string>> = {
  K: "玉",
  R: "飛",
  B: "角",
  G: "金",
  S: "銀",
  N: "桂",
  L: "香",
  P: "歩",
};
const SHOGI_PROMOTED_GLYPHS: Readonly<Record<string, string>> = {
  R: "龍",
  B: "馬",
  S: "全",
  N: "圭",
  L: "杏",
  P: "と",
};

const KANJI_NUMERALS = [
  "",
  "",
  "二",
  "三",
  "四",
  "五",
  "六",
  "七",
  "八",
  "九",
  "十",
  "十一",
  "十二",
  "十三",
  "十四",
  "十五",
  "十六",
  "十七",
  "十八",
];

/**
 * BOD format: gote hand, board with file/rank labels, sente hand, move
 * number. Gote pieces carry a "v" prefix, empty squares are "・".
 */
function shogiDiagram(
  board: ShogiBoard,
  handCounts: ReadonlyMap<string, { sente: number; gote: number }>,
  moveNumber: number,
): string {
  const handText = (sente: boolean): string => {
    const parts: string[] = [];
    for (const type of "RBGSNLP") {
      const count = handCounts.get(type)?.[sente ? "sente" : "gote"] ?? 0;
      if (count > 0) parts.push(`${SHOGI_GLYPHS[type]}${KANJI_NUMERALS[count] ?? count}`);
    }
    return parts.length === 0 ? "なし" : parts.join("　");
  };
  const rows: string[] = [
    `後手の持駒：${handText(false)}`,
    "  ９ ８ ７ ６ ５ ４ ３ ２ １",
    "+---------------------------+",
  ];
  for (let y = 0; y < 9; y += 1) {
    let row = "|";
    for (let x = 0; x < 9; x += 1) {
      const piece = board[y * 9 + x] ?? null;
      if (piece === null) row += " ・";
      else {
        const glyph = piece.promoted
          ? (SHOGI_PROMOTED_GLYPHS[piece.type] ?? SHOGI_GLYPHS[piece.type] ?? piece.type)
          : (SHOGI_GLYPHS[piece.type] ?? piece.type);
        row += piece.sente ? (glyph.length === 1 ? ` ${glyph}` : glyph) : `v${glyph}`;
      }
    }
    rows.push(`${row}|${"一二三四五六七八九"[y]}`);
  }
  rows.push("+---------------------------+");
  rows.push(`先手の持駒：${handText(true)}`);
  rows.push(`手数＝${moveNumber}`);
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

function shogiHash(
  board: ShogiBoard,
  handCounts: ReadonlyMap<string, { sente: number; gote: number }>,
  senteToMove: boolean,
): string {
  const next = splitmix64(0x646174612d73686fn); // "data-sho"
  // Board keys: 8 piece types (PLNSGBRK) x promoted x side x 81 squares.
  const boardKeys = Array.from({ length: 8 * 2 * 2 * 81 }, () => next());
  // Hand keys: 7 types x side x count up to 18.
  const handKeys = Array.from({ length: 7 * 2 * 19 }, () => next());
  const sideKey = next();
  let hash = 0n;
  board.forEach((piece, square) => {
    if (piece === null || piece === undefined) return;
    const index =
      (("PLNSGBRK".indexOf(piece.type) * 2 + (piece.promoted ? 1 : 0)) * 2 +
        (piece.sente ? 0 : 1)) *
        81 +
      square;
    hash ^= boardKeys[index]!;
  });
  for (const [piece, counts] of handCounts) {
    if (counts.sente > 0)
      hash ^= handKeys[("PLNSGBRK".indexOf(piece) * 2 + 0) * 19 + counts.sente]!;
    if (counts.gote > 0) hash ^= handKeys[("PLNSGBRK".indexOf(piece) * 2 + 1) * 19 + counts.gote]!;
  }
  if (!senteToMove) hash ^= sideKey;
  return hashHex(hash);
}

/** Initial board and hands, decoded from the trusted initial SFEN. */
function shogiInitialState(): { board: ShogiBoard; hands: Map<string, number> } {
  const board: ShogiBoard = Array<ShogiPiece | null>(81).fill(null);
  const ranks = SHOGI_INITIAL_SFEN.split(" ")[0]!.split("/");
  for (let y = 0; y < 9; y += 1) {
    let x = 0;
    for (const ch of ranks[y]!) {
      if (/[1-9]/.test(ch)) x += Number(ch);
      else {
        board[y * 9 + x] = {
          type: ch.toUpperCase(),
          promoted: false,
          sente: ch === ch.toUpperCase(),
        };
        x += 1;
      }
    }
  }
  return { board, hands: new Map() };
}

const KANJI_DIGITS: Readonly<Record<string, number>> = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};
const KANJI_PIECES: Readonly<Record<string, string>> = {
  歩: "P",
  香: "L",
  桂: "N",
  銀: "S",
  金: "G",
  角: "B",
  飛: "R",
  玉: "K",
  王: "K",
};
const KANJI_PROMOTED: Readonly<Record<string, string>> = {
  と: "P",
  馬: "B",
  龍: "R",
  竜: "R",
};

function normalizeKifuText(input: string): string {
  return input
    .replace(/[０-９]/g, (ch) => String(ch.charCodeAt(0) - 0xff10))
    .replace(/[Ａ-Ｚａ-ｚ]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - (ch <= "Ｚ" ? 0xfee0 : 0xfee0)),
    );
}

/** Splits kifu text into move tokens (USI or Japanese), dropping markers. */
function kifuTokens(input: string): string[] {
  const spaced = normalizeKifuText(input)
    .replace(/([▲△☗☖])/g, " $1")
    // Markerless Japanese concatenation: a new move starts at a file digit
    // or 同 right after a piece/suffix character.
    .replace(
      /(?<=[歩香桂銀金角飛玉王と馬龍竜成打右左直上引寄])(?=[1-9][一二三四五六七八九]|同[歩香桂銀金角飛玉王と馬龍竜])/g,
      " ",
    );
  const tokens: string[] = [];
  for (const raw of spaced.split(/[\s,、/_]+/)) {
    const token = raw.replace(/^[▲△☗☖]/, "").replace(/^\d+[.．:：]/, "");
    if (token === "" || /^(投了|中断|千日手|持将棋|詰み|切れ負け|反則)/.test(token)) continue;
    // Concatenated USI without separators is unambiguous (fixed move
    // shapes), so accept and split it too.
    if (/^(?:[1-9][a-i][1-9][a-i]\+?|[PLNSGBR]\*[1-9][a-i])+$/.test(token) && token.length > 5) {
      tokens.push(...token.match(/[1-9][a-i][1-9][a-i]\+?|[PLNSGBR]\*[1-9][a-i]/g)!);
    } else {
      tokens.push(token);
    }
  }
  return tokens;
}

interface JapaneseMoveSpec {
  readonly to: number | null; // null means 同 (same square as previous)
  readonly pieceType: string;
  readonly wasPromoted: boolean;
  readonly promote: boolean | null;
  readonly drop: boolean | null;
  readonly fromHint: number | null;
  readonly disambiguation: string;
}

function parseJapaneseMove(token: string): JapaneseMoveSpec | null {
  let rest = token;
  let fromHint: number | null = null;
  const hint = rest.match(/\((\d)(\d)\)$/);
  if (hint) {
    fromHint = (Number(hint[2]) - 1) * 9 + (9 - Number(hint[1]));
    rest = rest.slice(0, -4);
  }
  let to: number | null;
  if (rest.startsWith("同")) {
    to = null;
    rest = rest.slice(1);
  } else {
    const dest = rest.match(/^([1-9])([一二三四五六七八九1-9])/);
    if (!dest) return null;
    const file = Number(dest[1]);
    const rank = KANJI_DIGITS[dest[2]!] ?? Number(dest[2]);
    to = (rank - 1) * 9 + (9 - file);
    rest = rest.slice(dest[0].length);
  }
  let pieceType: string | undefined;
  let wasPromoted = false;
  const promotedMatch = rest.match(/^(成香|成桂|成銀)/);
  if (promotedMatch) {
    pieceType = { 成香: "L", 成桂: "N", 成銀: "S" }[promotedMatch[1] as "成香"];
    wasPromoted = true;
    rest = rest.slice(2);
  } else if (rest[0] !== undefined && KANJI_PROMOTED[rest[0]]) {
    pieceType = KANJI_PROMOTED[rest[0]];
    wasPromoted = true;
    rest = rest.slice(1);
  } else if (rest[0] !== undefined && KANJI_PIECES[rest[0]]) {
    pieceType = KANJI_PIECES[rest[0]];
    rest = rest.slice(1);
  }
  if (pieceType === undefined) return null;
  let promote: boolean | null = null;
  let drop: boolean | null = null;
  if (rest.includes("不成")) promote = false;
  else if (rest.includes("成")) promote = true;
  if (rest.includes("打")) drop = true;
  const disambiguation = [...rest].filter((ch) => "右左直上引寄".includes(ch)).join("");
  return { to, pieceType, wasPromoted, promote, drop, fromHint, disambiguation };
}

const shogiFileOf = (i: number): number => 9 - (i % 9);
const shogiRankOf = (i: number): number => Math.floor(i / 9) + 1;

function disambiguate(moves: ShogiMove[], spec: JapaneseMoveSpec, sente: boolean): ShogiMove[] {
  let result = moves;
  for (const ch of spec.disambiguation) {
    const filtered = result.filter((move) => {
      if (move.from === null) return false;
      const fromFile = shogiFileOf(move.from);
      const toFile = shogiFileOf(move.to);
      const fromRank = shogiRankOf(move.from);
      const toRank = shogiRankOf(move.to);
      switch (ch) {
        case "直":
          return fromFile === toFile;
        case "寄":
          return fromRank === toRank;
        case "上":
          return sente ? fromRank > toRank : fromRank < toRank;
        case "引":
          return sente ? fromRank < toRank : fromRank > toRank;
        case "右":
          return sente ? fromFile < toFile : fromFile > toFile;
        case "左":
          return sente ? fromFile > toFile : fromFile < toFile;
        default:
          return true;
      }
    });
    if (filtered.length > 0) result = filtered;
  }
  return result;
}

function parseShogiKifu(input: string): Result<ShogiData> {
  const tokens = kifuTokens(input);
  if (tokens.length === 0)
    return err("Expected an SFEN, USI kifu (7g7f_3c3d), or Japanese kifu (☗7六歩☖3四歩).");
  const isJapanese = tokens.some((token) => /[^ -~]/.test(token));
  let { board, hands } = shogiInitialState();
  let sente = true;
  let previousTo: number | null = null;
  const played: string[] = [];
  const playedMoves: { move: ShogiMove; sente: boolean; previousTo: number | null }[] = [];
  for (const token of tokens) {
    const legal = shogiLegalMoves(board, hands, sente, true);
    let move: ShogiMove | undefined;
    if (/^[1-9][a-i][1-9][a-i]\+?$/.test(token) || /^[PLNSGBR]\*[1-9][a-i]$/.test(token)) {
      move = legal.find((candidate) => candidate.notation === token);
    } else {
      const spec = parseJapaneseMove(token);
      if (spec === null) return err(`Cannot parse kifu move: ${token}`);
      const to = spec.to ?? previousTo;
      if (to === null) return err(`同 has no previous move: ${token}`);
      let candidates = legal.filter(
        (candidate) =>
          candidate.to === to &&
          candidate.pieceType === spec.pieceType &&
          candidate.wasPromoted === spec.wasPromoted &&
          (spec.promote === null || candidate.promote === spec.promote) &&
          (spec.drop === null || candidate.drop === spec.drop) &&
          (spec.fromHint === null || candidate.from === spec.fromHint),
      );
      // A bare piece name with no 打 still usually means a board move when
      // both exist; prefer board moves, then disambiguation words.
      if (spec.drop === null && candidates.some((c) => !c.drop))
        candidates = candidates.filter((c) => !c.drop);
      candidates = disambiguate(candidates, spec, sente);
      if (candidates.length > 1)
        return err(
          `Ambiguous kifu move: ${token} (${candidates.map((c) => c.notation).join(", ")})`,
        );
      move = candidates[0];
    }
    if (move === undefined) return err(`Illegal kifu move: ${token}`);
    playedMoves.push({ move, sente, previousTo });
    board = move.board;
    hands = move.hands;
    previousTo = move.to;
    played.push(move.notation);
    sente = !sente;
  }
  const handCounts = handCountsFromMap(hands);
  const sfen = normalizeSfen(board, sente ? "b" : "w", handCounts, String(played.length + 1));
  const result = parseSfen(sfen);
  if (!result.ok) return result;
  return ok({
    ...result.value,
    inputKind: isJapanese ? "japanese-kifu" : "usi-kifu",
    movesApplied: played.length,
    kifu: played.join("_"),
    kifuJapanese: playedMoves
      .map(({ move, sente: moveSente, previousTo: prev }) => {
        const marker = moveSente ? "\u2617" : "\u2616";
        if (prev !== null && move.to === prev && !move.drop) {
          const glyph = move.wasPromoted
            ? (SHOGI_PROMOTED_GLYPHS[move.pieceType] ?? SHOGI_GLYPHS[move.pieceType]!)
            : SHOGI_GLYPHS[move.pieceType]!;
          return `${marker}同${glyph}${move.promote ? "成" : ""}`;
        }
        return `${marker}${shogiJapaneseNotation(move)}`;
      })
      .join(""),
  });
}

function handCountsFromMap(
  hands: ReadonlyMap<string, number>,
): Map<string, { sente: number; gote: number }> {
  const handCounts = new Map<string, { sente: number; gote: number }>();
  for (const [key, count] of hands) {
    if (count === 0) continue;
    const piece = key[1]!;
    const entry = handCounts.get(piece) ?? { sente: 0, gote: 0 };
    if (key[0] === "b") entry.sente = count;
    else entry.gote = count;
    handCounts.set(piece, entry);
  }
  return handCounts;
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

/** Japanese notation for a legal move: destination, piece, 成/打 suffix. */
function shogiJapaneseNotation(move: ShogiMove): string {
  const file = "987654321"[move.to % 9]!;
  const rank = "一二三四五六七八九"[Math.floor(move.to / 9)]!;
  const glyph = move.wasPromoted
    ? (SHOGI_PROMOTED_GLYPHS[move.pieceType] ?? SHOGI_GLYPHS[move.pieceType]!)
    : SHOGI_GLYPHS[move.pieceType]!;
  const suffix = move.drop ? "打" : move.promote ? "成" : "";
  return `${file}${rank}${glyph}${suffix}`;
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

function shogiAttackedCount(board: ShogiBoard, bySente: boolean): number {
  let total = 0;
  for (let i = 0; i < 81; i += 1) if (shogiSquareAttacked(board, i, bySente)) total += 1;
  return total;
}

function shogiDeclarationPoints(
  board: ShogiBoard,
  handCounts: ReadonlyMap<string, { sente: number; gote: number }>,
  sente: boolean,
): number {
  let points = 0;
  board.forEach((piece, i) => {
    if (piece === null || piece.sente !== sente || piece.type === "K") return;
    const y = Math.floor(i / 9);
    if (sente ? y <= 2 : y >= 6) points += piece.type === "R" || piece.type === "B" ? 5 : 1;
  });
  for (const [piece, counts] of handCounts)
    points += (sente ? counts.sente : counts.gote) * (piece === "R" || piece === "B" ? 5 : 1);
  return points;
}

function shogiKingInCamp(board: ShogiBoard, sente: boolean): boolean {
  const king = board.findIndex((p) => p?.type === "K" && p.sente === sente);
  const y = Math.floor(king / 9);
  return sente ? y <= 2 : y >= 6;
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
