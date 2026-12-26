import { err, ok, type Result } from "./result";

export interface UnicodeData {
  readonly canonical: string;
  /** Canonical URL parameter: bare uppercase hex, e.g. "3106C". */
  readonly queryValue: string;
  readonly character: string;
  readonly codePoint: number;
  readonly plane: string;
  readonly block: string;
  readonly category: string;
  readonly categoryCode: string;
  readonly script: string;
  readonly properties: readonly string[];
  readonly utf8Bytes: readonly number[];
  readonly utf16Units: readonly number[];
  readonly htmlEntity: string;
  readonly percentEncoded: string;
  readonly isKanji: boolean;
  readonly isEmoji: boolean;
  /** Code points of each normalization form, as U+XXXX lists. */
  readonly normalization: {
    readonly nfc: readonly string[];
    readonly nfd: readonly string[];
    readonly nfkc: readonly string[];
    readonly nfkd: readonly string[];
  };
  readonly uppercase: string;
  readonly lowercase: string;
  /** Decimal HTML entity, e.g. "&#x3042;" is htmlEntity; this is "&#12354;". */
  readonly decimalEntity: string;
  /** Escapes for Python, Rust, and Go string literals. */
  readonly pythonEscape: string;
  readonly rustEscape: string;
  readonly goEscape: string;
  /** Code point in binary and octal. */
  readonly codePointBinary: string;
  readonly codePointOctal: string;
  /** Whether the code point is assigned (general category is not Cn). */
  readonly isAssigned: boolean;
  /** Assigned and not a control/format/private-use/line-separator character. */
  readonly isPrintable: boolean;
  /** Neighboring code points as "U+XXXX char", null at the ends / surrogates. */
  readonly previousCodePoint: string | null;
  readonly nextCodePoint: string | null;
}

export interface EmojiData {
  readonly canonical: string;
  readonly codePoints: readonly string[];
  readonly components: readonly { readonly codePoint: string; readonly role: string }[];
  readonly graphemes: number;
  readonly hasZwj: boolean;
  readonly hasSkinToneModifier: boolean;
  readonly hasVariationSelector: boolean;
  readonly isFlag: boolean;
  readonly isKeycap: boolean;
  readonly isTagFlag: boolean;
  readonly utf8Bytes: number;
  readonly utf16Units: number;
  /**
   * The five skin-tone variants (U+1F3FB..U+1F3FF applied to the first
   * modifier base), when the emoji has a modifier base. Empty otherwise.
   */
  readonly skinToneVariations: readonly string[];
  /** ISO 3166-1 alpha-2 code decoded from regional indicators, for flags. */
  readonly flagCountryCode: string | null;
  /** Subdivision code decoded from tag characters, for tag flags. */
  readonly tagSubdivision: string | null;
  /** Base character of a keycap sequence, e.g. "1" or "#". */
  readonly keycapBase: string | null;
  /** ZWJ-separated component emoji, when the sequence contains U+200D. */
  readonly zwjComponents: readonly string[];
  /** Whether the first code point defaults to emoji presentation. */
  readonly defaultEmojiPresentation: boolean;
  /** The sequence with VS15 (text) and VS16 (emoji) presentation forced. */
  readonly textPresentationForm: string;
  readonly emojiPresentationForm: string;
  /** The sequence with variation selectors removed. */
  readonly withoutVariationSelectors: string;
}

const BLOCKS: readonly (readonly [number, number, string])[] = [
  [0x0000, 0x007f, "Basic Latin"],
  [0x0080, 0x00ff, "Latin-1 Supplement"],
  [0x0100, 0x024f, "Latin Extended-A/B"],
  [0x0250, 0x02af, "IPA Extensions"],
  [0x0300, 0x036f, "Combining Diacritical Marks"],
  [0x0370, 0x03ff, "Greek and Coptic"],
  [0x0400, 0x04ff, "Cyrillic"],
  [0x0590, 0x05ff, "Hebrew"],
  [0x0600, 0x06ff, "Arabic"],
  [0x0900, 0x097f, "Devanagari"],
  [0x2000, 0x206f, "General Punctuation"],
  [0x2070, 0x209f, "Superscripts and Subscripts"],
  [0x20a0, 0x20bf, "Currency Symbols"],
  [0x2100, 0x214f, "Letterlike Symbols"],
  [0x2190, 0x21ff, "Arrows"],
  [0x2200, 0x22ff, "Mathematical Operators"],
  [0x3000, 0x303f, "CJK Symbols and Punctuation"],
  [0x3040, 0x309f, "Hiragana"],
  [0x30a0, 0x30ff, "Katakana"],
  [0x3100, 0x312f, "Bopomofo"],
  [0x31a0, 0x31bf, "Bopomofo Extended"],
  [0x31c0, 0x31ef, "CJK Strokes"],
  [0x31f0, 0x31ff, "Katakana Phonetic Extensions"],
  [0x3200, 0x32ff, "Enclosed CJK Letters and Months"],
  [0x3300, 0x33ff, "CJK Compatibility"],
  [0x3400, 0x4dbf, "CJK Unified Ideographs Extension A"],
  [0x4e00, 0x9fff, "CJK Unified Ideographs"],
  [0xa000, 0xa48f, "Yi Syllables"],
  [0xac00, 0xd7af, "Hangul Syllables"],
  [0xf900, 0xfaff, "CJK Compatibility Ideographs"],
  [0xfe00, 0xfe0f, "Variation Selectors"],
  [0xfe30, 0xfe4f, "CJK Compatibility Forms"],
  [0xff00, 0xffef, "Halfwidth and Fullwidth Forms"],
  [0x1f000, 0x1f02f, "Mahjong Tiles"],
  [0x1f0a0, 0x1f0ff, "Playing Cards"],
  [0x1f100, 0x1f1ff, "Enclosed Alphanumeric Supplement"],
  [0x1f200, 0x1f2ff, "Enclosed Ideographic Supplement"],
  [0x1f300, 0x1f5ff, "Miscellaneous Symbols and Pictographs"],
  [0x1f600, 0x1f64f, "Emoticons"],
  [0x1f650, 0x1f67f, "Ornamental Dingbats"],
  [0x1f680, 0x1f6ff, "Transport and Map Symbols"],
  [0x1f900, 0x1f9ff, "Supplemental Symbols and Pictographs"],
  [0x1fa70, 0x1faff, "Symbols and Pictographs Extended-A"],
  [0x20000, 0x2a6df, "CJK Unified Ideographs Extension B"],
  [0x2a700, 0x2ebef, "CJK Unified Ideographs Extensions C-F"],
  [0x2ebf0, 0x2ee5f, "CJK Unified Ideographs Extension I"],
  [0x30000, 0x3134f, "CJK Unified Ideographs Extension G"],
  [0x31350, 0x323af, "CJK Unified Ideographs Extension H"],
  [0xe0000, 0xe007f, "Tags"],
  [0xe0100, 0xe01ef, "Variation Selectors Supplement"],
];

const CATEGORIES: readonly (readonly [string, string])[] = [
  ["Lu", "Uppercase letter"],
  ["Ll", "Lowercase letter"],
  ["Lt", "Titlecase letter"],
  ["Lm", "Modifier letter"],
  ["Lo", "Other letter"],
  ["Mn", "Nonspacing mark"],
  ["Mc", "Spacing mark"],
  ["Me", "Enclosing mark"],
  ["Nd", "Decimal number"],
  ["Nl", "Letter number"],
  ["No", "Other number"],
  ["Pc", "Connector punctuation"],
  ["Pd", "Dash punctuation"],
  ["Ps", "Open punctuation"],
  ["Pe", "Close punctuation"],
  ["Pi", "Initial punctuation"],
  ["Pf", "Final punctuation"],
  ["Po", "Other punctuation"],
  ["Sm", "Math symbol"],
  ["Sc", "Currency symbol"],
  ["Sk", "Modifier symbol"],
  ["So", "Other symbol"],
  ["Zs", "Space separator"],
  ["Zl", "Line separator"],
  ["Zp", "Paragraph separator"],
  ["Cc", "Control"],
  ["Cf", "Format"],
  ["Cs", "Surrogate"],
  ["Co", "Private use"],
  ["Cn", "Unassigned"],
];

const SCRIPTS = [
  "Han",
  "Hiragana",
  "Katakana",
  "Latin",
  "Greek",
  "Cyrillic",
  "Arabic",
  "Hebrew",
  "Hangul",
  "Devanagari",
  "Thai",
  "Armenian",
  "Georgian",
  "Bopomofo",
  "Ethiopic",
  "Mongolian",
  "Tibetan",
  "Common",
  "Inherited",
] as const;

const PROPERTIES = [
  "Alphabetic",
  "White_Space",
  "Emoji",
  "Emoji_Presentation",
  "Emoji_Modifier",
  "Emoji_Modifier_Base",
  "Emoji_Component",
  "Extended_Pictographic",
  "Regional_Indicator",
  "ID_Start",
  "ID_Continue",
  "XID_Start",
  "XID_Continue",
  "Math",
  "Join_Control",
  "Grapheme_Extend",
  "Grapheme_Base",
  "Bidi_Mirrored",
  "Cased",
  "Case_Ignorable",
  "Changes_When_Lowercased",
  "Changes_When_Uppercased",
  "Dash",
  "Diacritic",
  "Extender",
  "Ideographic",
  "IDS_Binary_Operator",
  "IDS_Trinary_Operator",
  "Quotation_Mark",
  "Radical",
  "Soft_Dotted",
  "Terminal_Punctuation",
  "Sentence_Terminal",
  "Unified_Ideograph",
  "Variation_Selector",
  "Pattern_Syntax",
  "Noncharacter_Code_Point",
  "Default_Ignorable_Code_Point",
  "Deprecated",
  "Logical_Order_Exception",
] as const;

export function isKanjiCodePoint(codePoint: number): boolean {
  return (
    (codePoint >= 0x3400 && codePoint <= 0x4dbf) || // Extension A
    (codePoint >= 0x4e00 && codePoint <= 0x9fff) || // Unified
    (codePoint >= 0xf900 && codePoint <= 0xfaff) || // Compatibility
    (codePoint >= 0x20000 && codePoint <= 0x2a6df) || // Extension B
    (codePoint >= 0x2a700 && codePoint <= 0x2ebef) || // Extensions C-F
    (codePoint >= 0x2ebf0 && codePoint <= 0x2ee5f) || // Extension I
    (codePoint >= 0x30000 && codePoint <= 0x3134f) || // Extension G
    (codePoint >= 0x31350 && codePoint <= 0x323af) || // Extension H
    codePoint === 0x3005 ||
    codePoint === 0x3007
  );
}

function formatCodePoint(codePoint: number): string {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
}

export function parseUnicode(input: string): Result<UnicodeData> {
  // Accept U+XXXX, bare hexadecimal (the canonical URL form, e.g. 3106C),
  // or the character itself. Bare hex needs at least 4 digits so short
  // inputs stay unambiguous.
  const match = /^(?:u\+)?([0-9a-fA-F]{4,6})$/i.exec(input);
  let character: string;
  if (match?.[1]) {
    const codePoint = Number.parseInt(match[1], 16);
    if (codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff))
      return err(
        "Code point must be a Unicode scalar value (U+0000 to U+10FFFF, excluding surrogates).",
      );
    character = String.fromCodePoint(codePoint);
  } else {
    if ([...input].length !== 1) return err("Expected a single character or a U+XXXX code point.");
    character = input;
  }
  const codePoint = character.codePointAt(0)!;
  const utf8 = [...new TextEncoder().encode(character)];
  const utf16: number[] = [];
  for (let i = 0; i < character.length; i += 1) utf16.push(character.charCodeAt(i));
  const categoryEntry = CATEGORIES.find(([code]) =>
    new RegExp(`^\\p{General_Category=${code}}$`, "u").test(character),
  );
  const script =
    SCRIPTS.find((name) => new RegExp(`^\\p{Script=${name}}$`, "u").test(character)) ?? "Other";
  const properties = PROPERTIES.filter((name) => new RegExp(`^\\p{${name}}$`, "u").test(character));
  return ok({
    canonical: formatCodePoint(codePoint),
    queryValue: codePoint.toString(16).toUpperCase().padStart(4, "0"),
    character,
    codePoint,
    plane:
      codePoint <= 0xffff
        ? "BMP (0)"
        : codePoint <= 0x1ffff
          ? "SMP (1)"
          : codePoint <= 0x2ffff
            ? "SIP (2)"
            : `Plane ${Math.floor(codePoint / 0x10000)}`,
    block: BLOCKS.find(([lo, hi]) => codePoint >= lo && codePoint <= hi)?.[2] ?? "Other",
    category: categoryEntry?.[1] ?? "Other",
    categoryCode: categoryEntry?.[0] ?? "Cn",
    script,
    properties,
    utf8Bytes: utf8,
    utf16Units: utf16,
    htmlEntity: `&#x${codePoint.toString(16).toUpperCase()};`,
    percentEncoded: utf8.map((b) => `%${b.toString(16).toUpperCase().padStart(2, "0")}`).join(""),
    isKanji: isKanjiCodePoint(codePoint),
    isEmoji: /^\p{Extended_Pictographic}$/u.test(character),
    normalization: {
      nfc: codePointList(character.normalize("NFC")),
      nfd: codePointList(character.normalize("NFD")),
      nfkc: codePointList(character.normalize("NFKC")),
      nfkd: codePointList(character.normalize("NFKD")),
    },
    uppercase: character.toUpperCase(),
    lowercase: character.toLowerCase(),
    decimalEntity: `&#${codePoint};`,
    pythonEscape:
      codePoint <= 0xffff
        ? `\\u${codePoint.toString(16).toUpperCase().padStart(4, "0")}`
        : `\\U${codePoint.toString(16).toUpperCase().padStart(8, "0")}`,
    rustEscape: `\\u{${codePoint.toString(16).toUpperCase()}}`,
    goEscape:
      codePoint <= 0xffff
        ? `\\u${codePoint.toString(16).toUpperCase().padStart(4, "0")}`
        : `\\U${codePoint.toString(16).toUpperCase().padStart(8, "0")}`,
    codePointBinary: codePoint.toString(2),
    codePointOctal: codePoint.toString(8),
    isAssigned: (categoryEntry?.[0] ?? "Cn") !== "Cn",
    isPrintable: !["Cc", "Cf", "Cs", "Co", "Cn", "Zl", "Zp"].includes(categoryEntry?.[0] ?? "Cn"),
    previousCodePoint: neighborLabel(codePoint - 1),
    nextCodePoint: neighborLabel(codePoint + 1),
  });
}

function neighborLabel(codePoint: number): string | null {
  if (codePoint < 0 || codePoint > 0x10ffff) return null;
  if (codePoint >= 0xd800 && codePoint <= 0xdfff) return null;
  return `${formatCodePoint(codePoint)} ${String.fromCodePoint(codePoint)}`;
}

function codePointList(text: string): string[] {
  return [...text].map((c) => formatCodePoint(c.codePointAt(0)!));
}

function emojiRole(codePoint: number): string {
  if (codePoint === 0x200d) return "zero width joiner";
  if (codePoint === 0xfe0f) return "variation selector-16 (emoji presentation)";
  if (codePoint === 0xfe0e) return "variation selector-15 (text presentation)";
  if (codePoint >= 0x1f3fb && codePoint <= 0x1f3ff) return "skin tone modifier";
  if (codePoint >= 0x1f1e6 && codePoint <= 0x1f1ff)
    return `regional indicator ${String.fromCodePoint(codePoint - 0x1f1e6 + 0x41)}`;
  if (codePoint === 0x20e3) return "combining enclosing keycap";
  if (codePoint >= 0xe0020 && codePoint <= 0xe007e) return "tag character";
  if (codePoint === 0xe007f) return "cancel tag";
  if (/^\p{Extended_Pictographic}$/u.test(String.fromCodePoint(codePoint))) return "pictograph";
  return "base character";
}

export function parseEmoji(input: string): Result<EmojiData> {
  if (input === "") return err("Expected a single emoji.");
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const graphemes = [...segmenter.segment(input)].length;
  if (graphemes !== 1) return err("Expected a single emoji (one grapheme cluster).");
  const codePoints = [...input].map((c) => c.codePointAt(0)!);
  const isEmoji = codePoints.some(
    (cp) =>
      /^\p{Extended_Pictographic}$/u.test(String.fromCodePoint(cp)) ||
      (cp >= 0x1f1e6 && cp <= 0x1f1ff) ||
      cp === 0x20e3,
  );
  if (!isEmoji) return err("Expected an emoji, not a plain character.");
  return ok({
    canonical: input,
    codePoints: codePoints.map(formatCodePoint),
    components: codePoints.map((cp) => ({
      codePoint: formatCodePoint(cp),
      role: emojiRole(cp),
    })),
    graphemes,
    hasZwj: codePoints.includes(0x200d),
    hasSkinToneModifier: codePoints.some((cp) => cp >= 0x1f3fb && cp <= 0x1f3ff),
    hasVariationSelector: codePoints.includes(0xfe0f),
    isFlag: codePoints.length === 2 && codePoints.every((cp) => cp >= 0x1f1e6 && cp <= 0x1f1ff),
    isKeycap: codePoints.includes(0x20e3),
    isTagFlag: codePoints.some((cp) => cp >= 0xe0020 && cp <= 0xe007f),
    utf8Bytes: new TextEncoder().encode(input).length,
    utf16Units: input.length,
    skinToneVariations: skinToneVariationsOf(codePoints),
    flagCountryCode:
      codePoints.length === 2 && codePoints.every((cp) => cp >= 0x1f1e6 && cp <= 0x1f1ff)
        ? codePoints.map((cp) => String.fromCodePoint(cp - 0x1f1e6 + 0x41)).join("")
        : null,
    tagSubdivision: codePoints.some((cp) => cp >= 0xe0020 && cp <= 0xe007e)
      ? codePoints
          .filter((cp) => cp >= 0xe0020 && cp <= 0xe007e)
          .map((cp) => String.fromCodePoint(cp - 0xe0000))
          .join("")
      : null,
    keycapBase: codePoints.includes(0x20e3) ? String.fromCodePoint(codePoints[0]!) : null,
    zwjComponents: codePoints.includes(0x200d) ? input.split("\u200d") : [],
    defaultEmojiPresentation: /^\p{Emoji_Presentation}$/u.test(
      String.fromCodePoint(codePoints[0]!),
    ),
    textPresentationForm: `${stripVariationSelectors(input)}\uFE0E`,
    emojiPresentationForm: `${stripVariationSelectors(input)}\uFE0F`,
    withoutVariationSelectors: stripVariationSelectors(input),
  });
}

const SKIN_TONES = [0x1f3fb, 0x1f3fc, 0x1f3fd, 0x1f3fe, 0x1f3ff] as const;

/**
 * Applies each skin tone modifier after the first Emoji_Modifier_Base,
 * replacing an existing modifier when present. Sequences without a
 * modifier base (flags, keycaps, objects) yield no variations.
 */
function skinToneVariationsOf(codePoints: readonly number[]): string[] {
  const baseIndex = codePoints.findIndex((cp) =>
    /^\p{Emoji_Modifier_Base}$/u.test(String.fromCodePoint(cp)),
  );
  if (baseIndex === -1) return [];
  const withoutModifier = codePoints.filter((cp) => !SKIN_TONES.includes(cp as never));
  const insertAt = Math.min(baseIndex + 1, withoutModifier.length);
  return SKIN_TONES.map((tone) =>
    String.fromCodePoint(
      ...withoutModifier.slice(0, insertAt),
      tone,
      ...withoutModifier.slice(insertAt),
    ),
  );
}

function stripVariationSelectors(input: string): string {
  return [...input]
    .filter((c) => {
      const cp = c.codePointAt(0)!;
      return !(cp >= 0xfe00 && cp <= 0xfe0f) && !(cp >= 0xe0100 && cp <= 0xe01ef);
    })
    .join("");
}
