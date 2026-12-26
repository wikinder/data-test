"""Regenerate the bidi/combining-class, emoji CLDR name, and kanji variant tables.

Downloads (or reads from a local directory given as the first argument):
- UCD 18.0.0 DerivedBidiClass.txt and DerivedCombiningClass.txt
  -> src/unicode-classes-data.ts (merged ranges)
- Emoji 16.0 emoji-test.txt (CLDR short names and qualification status)
  -> src/emoji-names-data.ts
- UCD 18.0.0 Unihan.zip / Unihan_Variants.txt
  (kTraditionalVariant, kSimplifiedVariant, kSemanticVariant,
  kSpecializedSemanticVariant, kZVariant)
  -> src/kanji-variants-data.ts
"""
import io
import sys
import urllib.request
import zipfile
from pathlib import Path

UNICODE_VERSION = "18.0.0"
EMOJI_VERSION = "16.0"
BASE = f"https://www.unicode.org/Public/{UNICODE_VERSION}/ucd"
SOURCES = {
    "DerivedBidiClass.txt": f"{BASE}/extracted/DerivedBidiClass.txt",
    "DerivedCombiningClass.txt": f"{BASE}/extracted/DerivedCombiningClass.txt",
    "emoji-test.txt": f"https://www.unicode.org/Public/emoji/{EMOJI_VERSION}/emoji-test.txt",
    "Unihan.zip": f"{BASE}/Unihan.zip",
}
SRC = Path(__file__).resolve().parent.parent / "src"
local_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def fetch(name: str) -> bytes:
    if local_dir is not None and (local_dir / name).exists():
        return (local_dir / name).read_bytes()
    with urllib.request.urlopen(SOURCES[name]) as response:
        return response.read()


def parse_ranges(text: str):
    rows = []
    for line in text.splitlines():
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        span, value = (part.strip() for part in line.split(";", 1))
        if ".." in span:
            lo, hi = (int(part, 16) for part in span.split(".."))
        else:
            lo = hi = int(span, 16)
        rows.append((lo, hi, value))
    rows.sort()
    merged = []
    for lo, hi, value in rows:
        if merged and merged[-1][2] == value and merged[-1][1] + 1 >= lo:
            merged[-1] = (merged[-1][0], max(merged[-1][1], hi), value)
        else:
            merged.append((lo, hi, value))
    return merged


def ranges_literal(rows) -> str:
    return ",".join(f"[{lo},{hi},{value!r}]".replace("'", '"') for lo, hi, value in rows)


bidi = parse_ranges(fetch("DerivedBidiClass.txt").decode("utf-8"))
ccc = [
    row
    for row in parse_ranges(fetch("DerivedCombiningClass.txt").decode("utf-8"))
    if row[2] != "0"
]
(SRC / "unicode-classes-data.ts").write_text(
    f"""// Bidirectional classes and canonical combining classes as merged ranges
// [first, last, value]; combining class 0 (Not_Reordered) is the default and
// is not stored. Source: Unicode Character Database {UNICODE_VERSION}
// DerivedBidiClass.txt and DerivedCombiningClass.txt,
// {BASE}/extracted/
// Copyright (c) Unicode, Inc., licensed under the Unicode License v3:
// https://www.unicode.org/license.txt
// Regenerate with scripts/generate-deepening-data.py.
export const BIDI_RANGES: readonly (readonly [number, number, string])[] = [
  {ranges_literal(bidi)},
];
export const CCC_RANGES: readonly (readonly [number, number, string])[] = [
  {ranges_literal(ccc)},
];
""",
    encoding="utf-8",
)
print(f"bidi ranges {len(bidi)}, ccc ranges {len(ccc)}")

emoji_rows = []
group = subgroup = ""
for line in fetch("emoji-test.txt").decode("utf-8").splitlines():
    if line.startswith("# group:"):
        group = line.split(":", 1)[1].strip()
    elif line.startswith("# subgroup:"):
        subgroup = line.split(":", 1)[1].strip()
    elif line and not line.startswith("#"):
        data, comment = line.split("#", 1)
        code_points, status = (part.strip() for part in data.split(";", 1))
        # Comment is "<emoji> E<version> <CLDR short name>".
        parts = comment.strip().split(" ", 2)
        name = parts[2] if len(parts) == 3 else comment.strip()
        key = "-".join(part.lower() for part in code_points.split())
        emoji_rows.append((key, status, name, group, subgroup))
emoji_literal = ",\n".join(
    f'  "{key}": ["{status}", {name!r}, {group!r}, {subgroup!r}]'.replace("'", '"')
    for key, status, name, group, subgroup in emoji_rows
)
(SRC / "emoji-names-data.ts").write_text(
    f"""// Emoji CLDR short names, qualification status, and CLDR group/subgroup by
// hyphen-joined lowercase hex code points. Source: Unicode Emoji {EMOJI_VERSION}
// emoji-test.txt, https://www.unicode.org/Public/emoji/{EMOJI_VERSION}/emoji-test.txt
// Copyright (c) Unicode, Inc., licensed under the Unicode License v3:
// https://www.unicode.org/license.txt
// Regenerate with scripts/generate-deepening-data.py.
export const EMOJI_NAMES: Readonly<
  Record<string, readonly [string, string, string, string]>
> = {{
{emoji_literal},
}};
""",
    encoding="utf-8",
)
print(f"emoji entries {len(emoji_rows)}")

VARIANT_FIELDS = {
    "kTraditionalVariant": 0,
    "kSimplifiedVariant": 1,
    "kSemanticVariant": 2,
    "kSpecializedSemanticVariant": 2,
    "kZVariant": 3,
}
variants: dict[int, list[list[str]]] = {}
with zipfile.ZipFile(io.BytesIO(fetch("Unihan.zip"))) as archive:
    text = archive.read("Unihan_Variants.txt").decode("utf-8")
for line in text.splitlines():
    if not line or line.startswith("#"):
        continue
    code, field, value = line.split("\t")
    if field not in VARIANT_FIELDS:
        continue
    entry = variants.setdefault(int(code[2:], 16), [[], [], [], []])
    for target in value.split():
        char = chr(int(target.split("<")[0][2:], 16))
        bucket = entry[VARIANT_FIELDS[field]]
        if char not in bucket:
            bucket.append(char)
variant_lines = []
for cp in sorted(variants):
    fields = [" ".join(bucket) for bucket in variants[cp]]
    if any(fields):
        variant_lines.append(f"{cp:x}|{'|'.join(fields)}")
(SRC / "kanji-variants-data.ts").write_text(
    f"""// Kanji variants per code point (hex), fields separated by |:
// traditional (kTraditionalVariant), simplified (kSimplifiedVariant),
// semantic (kSemanticVariant + kSpecializedSemanticVariant), and
// z-variant (kZVariant). Source: Unihan Database (Unicode {UNICODE_VERSION})
// Unihan_Variants.txt, {BASE}/Unihan.zip
// Copyright (c) Unicode, Inc., licensed under the Unicode License v3:
// https://www.unicode.org/license.txt
// Regenerate with scripts/generate-deepening-data.py.
export const KANJI_VARIANTS_DATA = `{chr(10).join(variant_lines)}`;
""",
    encoding="utf-8",
)
print(f"kanji variant entries {len(variant_lines)}")
