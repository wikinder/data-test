import { EMOJI_NAMES } from "./emoji-names-data";

export interface EmojiName {
  /** CLDR short name, e.g. "sushi". */
  readonly cldrName: string;
  /** fully-qualified, minimally-qualified, unqualified, or component. */
  readonly status: string;
  readonly group: string;
  readonly subgroup: string;
}

/** CLDR name lookup by exact code point sequence (Emoji 16.0 emoji-test.txt). */
export function emojiName(codePoints: readonly number[]): EmojiName | null {
  const key = codePoints.map((cp) => cp.toString(16)).join("-");
  const entry = EMOJI_NAMES[key];
  if (!entry) return null;
  return { status: entry[0], cldrName: entry[1], group: entry[2], subgroup: entry[3] };
}
