import { UNICODE_NAMES_DATA, UNICODE_NAMES_VERSION } from "./unicode-names-data";

export { UNICODE_NAMES_VERSION };

const HANGUL_LEADS = [
  "G",
  "GG",
  "N",
  "D",
  "DD",
  "R",
  "M",
  "B",
  "BB",
  "S",
  "SS",
  "",
  "J",
  "JJ",
  "C",
  "K",
  "T",
  "P",
  "H",
] as const;
const HANGUL_VOWELS = [
  "A",
  "AE",
  "YA",
  "YAE",
  "EO",
  "E",
  "YEO",
  "YE",
  "O",
  "WA",
  "WAE",
  "OE",
  "YO",
  "U",
  "WEO",
  "WE",
  "WI",
  "YU",
  "EU",
  "YI",
  "I",
] as const;
const HANGUL_TAILS = [
  "",
  "G",
  "GG",
  "GS",
  "N",
  "NJ",
  "NH",
  "D",
  "L",
  "LG",
  "LM",
  "LB",
  "LS",
  "LT",
  "LP",
  "LH",
  "M",
  "B",
  "BS",
  "S",
  "SS",
  "NG",
  "J",
  "C",
  "K",
  "T",
  "P",
  "H",
] as const;

/**
 * Pattern-named ranges in Unicode 18.0.0 DerivedName.txt: the name is the
 * prefix followed by the code point in uppercase hex (at least 4 digits).
 */
const PATTERN_RANGES: readonly (readonly [number, number, string])[] = [
  [0x3400, 0x4dbf, "CJK UNIFIED IDEOGRAPH-"],
  [0x4e00, 0x9fff, "CJK UNIFIED IDEOGRAPH-"],
  [0xf900, 0xfa6d, "CJK COMPATIBILITY IDEOGRAPH-"],
  [0xfa70, 0xfad9, "CJK COMPATIBILITY IDEOGRAPH-"],
  [0x13460, 0x143fa, "EGYPTIAN HIEROGLYPH-"],
  [0x17000, 0x187ff, "TANGUT IDEOGRAPH-"],
  [0x18b00, 0x18cda, "KHITAN SMALL SCRIPT CHARACTER-"],
  [0x18cff, 0x18cff, "KHITAN SMALL SCRIPT CHARACTER-"],
  [0x18d00, 0x18d20, "TANGUT IDEOGRAPH-"],
  [0x18e00, 0x19191, "JURCHEN CHARACTER-"],
  [0x1b170, 0x1b2fb, "NUSHU CHARACTER-"],
  [0x20000, 0x2a6df, "CJK UNIFIED IDEOGRAPH-"],
  [0x2a700, 0x2b81e, "CJK UNIFIED IDEOGRAPH-"],
  [0x2b820, 0x2cead, "CJK UNIFIED IDEOGRAPH-"],
  [0x2ceb0, 0x2ebe0, "CJK UNIFIED IDEOGRAPH-"],
  [0x2ebf0, 0x2ee5d, "CJK UNIFIED IDEOGRAPH-"],
  [0x2f800, 0x2fa1d, "CJK COMPATIBILITY IDEOGRAPH-"],
  [0x30000, 0x3134a, "CJK UNIFIED IDEOGRAPH-"],
  [0x31350, 0x33479, "CJK UNIFIED IDEOGRAPH-"],
  [0x3d000, 0x3fc3f, "SMALL SEAL CHARACTER-"],
];

let table: Map<number, string> | null = null;

function loadTable(): Map<number, string> {
  if (table !== null) return table;
  const decoded = new Map<number, string>();
  let codePoint = 0;
  let previous = "";
  for (const line of UNICODE_NAMES_DATA.split("\n")) {
    const dot = line.indexOf(".");
    const colon = line.indexOf(":", dot);
    codePoint += Number.parseInt(line.slice(0, dot), 36);
    const shared = Number.parseInt(line.slice(dot + 1, colon), 36);
    const name = previous.slice(0, shared) + line.slice(colon + 1);
    decoded.set(codePoint, name);
    previous = name;
  }
  table = decoded;
  return table;
}

/**
 * The Unicode character name, or null when the code point has none
 * (unassigned, private use, control) or was assigned after the bundled
 * name table's Unicode version. Hangul syllable and CJK ideograph names
 * are algorithmic and always derived.
 */
export function unicodeName(codePoint: number): string | null {
  if (codePoint >= 0xac00 && codePoint <= 0xd7a3) {
    const index = codePoint - 0xac00;
    const lead = HANGUL_LEADS[Math.floor(index / 588)] ?? "";
    const vowel = HANGUL_VOWELS[Math.floor((index % 588) / 28)] ?? "";
    const tail = HANGUL_TAILS[index % 28] ?? "";
    return `HANGUL SYLLABLE ${lead}${vowel}${tail}`;
  }
  const hex = codePoint.toString(16).toUpperCase().padStart(4, "0");
  for (const [lo, hi, prefix] of PATTERN_RANGES) {
    if (codePoint >= lo && codePoint <= hi) return `${prefix}${hex}`;
  }
  return loadTable().get(codePoint) ?? null;
}
