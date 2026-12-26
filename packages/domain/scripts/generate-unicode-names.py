"""Regenerate src/unicode-names-data.ts from the Unicode Character Database.

Downloads DerivedName.txt for UNICODE_VERSION (or reads a local copy given
as the first argument). Algorithmic names (patterns containing '*', and
Hangul syllables) are not stored; src/unicode-names.ts derives them.
Names are front-coded in code point order: each line is
<delta base36>.<shared prefix length base36>:<suffix>.
"""
import sys
import urllib.request
from pathlib import Path

UNICODE_VERSION = "18.0.0"
URL = f"https://www.unicode.org/Public/{UNICODE_VERSION}/ucd/extracted/DerivedName.txt"

if len(sys.argv) > 1:
    text = Path(sys.argv[1]).read_text(encoding="utf-8")
else:
    with urllib.request.urlopen(URL) as response:
        text = response.read().decode("utf-8")

rows = []
for line in text.splitlines():
    line = line.split("#", 1)[0].strip()
    if not line:
        continue
    code_points, name = (part.strip() for part in line.split(";", 1))
    if "*" in name or ".." in code_points:
        continue  # algorithmic range; derived in unicode-names.ts
    code_point = int(code_points, 16)
    if 0xAC00 <= code_point <= 0xD7A3:
        continue  # Hangul syllable; derived in unicode-names.ts
    rows.append((code_point, name))
rows.sort()


def b36(n: int) -> str:
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    out = digits[n % 36]
    n //= 36
    while n:
        out = digits[n % 36] + out
        n //= 36
    return out


lines = []
prev_cp, prev_name = 0, ""
for cp, name in rows:
    shared = 0
    while shared < min(len(prev_name), len(name)) and prev_name[shared] == name[shared]:
        shared += 1
    lines.append(f"{b36(cp - prev_cp)}.{b36(shared)}:{name[shared:]}")
    prev_cp, prev_name = cp, name

header = f"""// Unicode character names for {len(rows)} code points whose names are not
// algorithmic (Hangul syllables and pattern-named ranges are derived in
// unicode-names.ts). Source: Unicode Character Database {UNICODE_VERSION}
// DerivedName.txt, {URL}
// Copyright (c) Unicode, Inc., licensed under the Unicode License v3:
// https://www.unicode.org/license.txt
// Front-coded lines: <code point delta base36>.<shared prefix base36>:<suffix>
export const UNICODE_NAMES_VERSION = "{UNICODE_VERSION}";
export const UNICODE_NAMES_DATA = `"""
out = Path(__file__).resolve().parent.parent / "src" / "unicode-names-data.ts"
out.write_text(header + "\n".join(lines) + "`;\n", encoding="utf-8")
print(len(rows), out.stat().st_size)
