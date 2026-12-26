import { BIDI_RANGES, CCC_RANGES } from "./unicode-classes-data";

export interface UnicodeClasses {
  /** Bidirectional class (DerivedBidiClass), e.g. "L", "R", "EN", "NSM". */
  readonly bidiClass: string;
  /** Canonical combining class; 0 is Not_Reordered. */
  readonly combiningClass: number;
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
  return {
    bidiClass: lookup(BIDI_RANGES, codePoint) ?? "L",
    combiningClass: Number(lookup(CCC_RANGES, codePoint) ?? "0"),
  };
}
