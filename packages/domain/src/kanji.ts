import { parseUnicode, type UnicodeData } from "./characters";
import { KANJI_DATA } from "./kanji-data";
import { KANJI_VARIANTS_DATA } from "./kanji-variants-data";
import { err, ok, type Result } from "./result";

export interface KanjiData extends UnicodeData {
  readonly onReadings: readonly string[];
  readonly kunReadings: readonly string[];
  readonly japaneseReadings: string | null;
  readonly radical: number | null;
  readonly radicalCharacter: string | null;
  readonly residualStrokes: number | null;
  readonly totalStrokes: number | null;
  readonly joyoYear: number | null;
  readonly gradeLevel: number | null;
  /** Unihan kTraditionalVariant (旧字体 direction from simplified/shinjitai). */
  readonly traditionalVariants: readonly string[];
  /** Unihan kSimplifiedVariant. */
  readonly simplifiedVariants: readonly string[];
  /** Unihan kSemanticVariant and kSpecializedSemanticVariant. */
  readonly semanticVariants: readonly string[];
  /** Unihan kZVariant (same abstract character, different glyph). */
  readonly zVariants: readonly string[];
}

interface KanjiEntry {
  readonly on: readonly string[];
  readonly kun: readonly string[];
  readonly japanese: string | null;
  readonly radical: number | null;
  readonly residualStrokes: number | null;
  readonly totalStrokes: number | null;
  readonly joyoYear: number | null;
  readonly gradeLevel: number | null;
}

let kanjiTable: Map<number, KanjiEntry> | null = null;

function loadKanjiTable(): Map<number, KanjiEntry> {
  if (kanjiTable !== null) return kanjiTable;
  const table = new Map<number, KanjiEntry>();
  for (const line of KANJI_DATA.split("\n")) {
    const [hex, rs, total, on, kun, japanese, joyo, grade] = line.split("|") as [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    const [radical, residual] = rs === "" ? [null, null] : rs.split(".").map(Number);
    table.set(Number.parseInt(hex, 16), {
      on: on === "" ? [] : on.split(" "),
      kun: kun === "" ? [] : kun.split(" "),
      japanese: japanese === "" ? null : japanese,
      radical: radical ?? null,
      residualStrokes: residual ?? null,
      totalStrokes: total === "" ? null : Number(total),
      joyoYear: joyo === "" ? null : Number(joyo),
      gradeLevel: grade === "" ? null : Number(grade),
    });
  }
  kanjiTable = table;
  return table;
}

function splitVariantField(field: string): string[] {
  return field === "" ? [] : field.split(" ");
}

let variantTable: Map<number, readonly (readonly string[])[]> | null = null;

function loadVariantTable(): Map<number, readonly (readonly string[])[]> {
  if (variantTable !== null) return variantTable;
  const table = new Map<number, readonly (readonly string[])[]>();
  for (const line of KANJI_VARIANTS_DATA.split("\n")) {
    const [hex, traditional, simplified, semantic, z] = line.split("|") as [
      string,
      string,
      string,
      string,
      string,
    ];
    table.set(Number.parseInt(hex, 16), [
      splitVariantField(traditional),
      splitVariantField(simplified),
      splitVariantField(semantic),
      splitVariantField(z),
    ]);
  }
  variantTable = table;
  return table;
}

export function parseKanji(input: string): Result<KanjiData> {
  const result = parseUnicode(input);
  if (!result.ok) return result;
  if (!result.value.isKanji) return err("Expected a single kanji (CJK unified ideograph).");
  const entry = loadKanjiTable().get(result.value.codePoint);
  return ok({
    ...result.value,
    onReadings: entry?.on ?? [],
    kunReadings: entry?.kun ?? [],
    japaneseReadings: entry?.japanese ?? null,
    radical: entry?.radical ?? null,
    radicalCharacter:
      entry?.radical != null && entry.radical >= 1 && entry.radical <= 214
        ? String.fromCodePoint(0x2f00 + entry.radical - 1)
        : null,
    residualStrokes: entry?.residualStrokes ?? null,
    totalStrokes: entry?.totalStrokes ?? null,
    joyoYear: entry?.joyoYear ?? null,
    gradeLevel: entry?.gradeLevel ?? null,
    traditionalVariants: loadVariantTable().get(result.value.codePoint)?.[0] ?? [],
    simplifiedVariants: loadVariantTable().get(result.value.codePoint)?.[1] ?? [],
    semanticVariants: loadVariantTable().get(result.value.codePoint)?.[2] ?? [],
    zVariants: loadVariantTable().get(result.value.codePoint)?.[3] ?? [],
  });
}
