import { AGE_RANGES, BLOCK_RANGES } from "./unicode-age-blocks-data";
import { BIDI_RANGES, CCC_RANGES } from "./unicode-classes-data";

export interface UnicodeClasses {
  /** Bidirectional class (DerivedBidiClass), e.g. "L", "R", "EN", "NSM". */
  readonly bidiClass: string;
  /** Canonical combining class; 0 is Not_Reordered. */
  readonly combiningClass: number;
  /** Unicode version that first assigned the code point; null if unassigned. */
  readonly age: string | null;
  /** Full UCD block: name, inclusive range, size, offset within the block. */
  readonly block: {
    readonly name: string;
    readonly start: number;
    readonly end: number;
    readonly size: number;
    readonly offset: number;
  } | null;
}

function lookup(
  ranges: readonly (readonly [number, number, string])[],
  codePoint: number,
): string | null {
  let lo = 0;
  let hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const range = ranges[mid]!;
    if (codePoint < range[0]) hi = mid - 1;
    else if (codePoint > range[1]) lo = mid + 1;
    else return range[2];
  }
  return null;
}

/**
 * Bidi and combining classes from the UCD 18.0.0 derived tables. Unassigned
 * code points take the derived default bidi class of their block range as
 * stored in the table; combining class defaults to 0.
 */
export function unicodeClasses(codePoint: number): UnicodeClasses {
  const blockRange = BLOCK_RANGES.find(([start, end]) => codePoint >= start && codePoint <= end);
  return {
    bidiClass: lookup(BIDI_RANGES, codePoint) ?? "L",
    combiningClass: Number(lookup(CCC_RANGES, codePoint) ?? "0"),
    age: lookup(AGE_RANGES, codePoint),
    block:
      blockRange === undefined
        ? null
        : {
            name: blockRange[2],
            start: blockRange[0],
            end: blockRange[1],
            size: blockRange[1] - blockRange[0] + 1,
            offset: codePoint - blockRange[0],
          },
  };
}
