"use client";

import {
  parseChess,
  parseColor,
  parseDate,
  parseEmoji,
  parseShogi,
  parseUnicode,
  type KanjiData,
  type UnicodeData,
} from "@wikinder/domain";
import { Suspense, useEffect, useRef, useState } from "react";
import type { Described, Row } from "./integer-rows";
import { useSearchParams } from "next/navigation";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

type Category = "integer" | "date" | "color" | "unicode" | "kanji" | "emoji" | "chess" | "shogi";

const CATEGORIES: readonly Category[] = [
  "integer",
  "date",
  "color",
  "unicode",
  "kanji",
  "emoji",
  "chess",
  "shogi",
];

const FORMS: readonly { category: Category; label: string; placeholder: string }[] = [
  { category: "integer", label: "Integer", placeholder: "1111111111111111111" },
  { category: "date", label: "Date", placeholder: "1969-07-20" },
  { category: "color", label: "Color code", placeholder: "7f3fbf" },
  { category: "unicode", label: "Unicode character", placeholder: "10FFFF" },
  { category: "kanji", label: "Kanji", placeholder: "𱁬" },
  { category: "emoji", label: "Emoji", placeholder: "👨‍👩‍👧‍👦" },
  {
    category: "chess",
    label: "Chess position (FEN)",
    placeholder: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
  {
    category: "shogi",
    label: "Shogi position (SFEN / kifu)",
    placeholder:
      "\u26177\u516D\u6B69\u26163\u56DB\u6B69\u26172\u4E8C\u89D2\u6210\u2616\u540C\u9280",
  },
];

const EXAMPLES: readonly { label: string; category: Category; value: string }[] = [
  { label: "Integer: 1111111111111111111", category: "integer", value: "1111111111111111111" },
  { label: "Date: 1969-07-20", category: "date", value: "1969-07-20" },
  { label: "Color code: #7f3fbf", category: "color", value: "7f3fbf" },
  { label: "Unicode character: U+10FFFF", category: "unicode", value: "10FFFF" },
  { label: "Kanji: \u{3106C} (U+3106C)", category: "kanji", value: "\u{3106C}" },
  {
    label: "Emoji: \u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}",
    category: "emoji",
    value: "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}",
  },
  {
    label: "Chess position: fool's mate (FEN)",
    category: "chess",
    value: "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3",
  },
  {
    label:
      "Shogi kifu from the initial position (Japanese): \u26177\u516D\u6B69\u26163\u56DB\u6B69\u26172\u4E8C\u89D2\u6210\u2616\u540C\u9280",
    category: "shogi",
    value: "\u26177\u516D\u6B69\u26163\u56DB\u6B69\u26172\u4E8C\u89D2\u6210\u2616\u540C\u9280",
  },
  {
    label: "Shogi kifu from the initial position (USI): 7g7f_3c3d_8h2b+_3a2b",
    category: "shogi",
    value: "7g7f_3c3d_8h2b+_3a2b",
  },
  {
    label: "Shogi position: initial position (SFEN)",
    category: "shogi",
    value: "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1",
  },
];

export default function Page() {
  return (
    <Suspense
      fallback={
        <main>
          <h1>Data</h1>
        </main>
      }
    >
      <DataPage />
    </Suspense>
  );
}

function DataPage() {
  const searchParams = useSearchParams();
  // Legacy alias: ?number= was renamed to ?integer= for strictness; old
  // URLs keep working and the canonical URL shown uses integer.
  const present = CATEGORIES.filter(
    (category) =>
      searchParams.has(category) || (category === "integer" && searchParams.has("number")),
  );
  const inputFor = (category: Category): string =>
    searchParams.get(category) ??
    (category === "integer" ? (searchParams.get("number") ?? "") : "");

  // Legacy ?number= URLs are rewritten to the canonical ?integer= in
  // place, so the address bar never keeps showing "number".
  useEffect(() => {
    if (!searchParams.has("number")) return;
    const url = new URL(window.location.href);
    const value = url.searchParams.get("number");
    url.searchParams.delete("number");
    if (value !== null && !url.searchParams.has("integer")) url.searchParams.set("integer", value);
    window.history.replaceState(null, "", url);
  }, [searchParams]);

  const firstInput = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (event.key === "/" && !typing) {
        event.preventDefault();
        firstInput.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <main id="main">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header>
        <h1>
          <a href={`${BASE_PATH}/`}>Data</a>
        </h1>
        <p>Foundational, calculable data for regular inputs.</p>
      </header>

      {present.length === 1 ? (
        // Detail page: only this category's input box. The full list of
        // category inputs belongs to the top page alone.
        <section aria-label="Category" className="forms">
          {FORMS.filter((form) => form.category === present[0]).map((form) => (
            <CategoryForm
              key={form.category}
              {...form}
              defaultValue={inputFor(form.category)}
              inputRef={firstInput}
            />
          ))}
        </section>
      ) : (
        <section aria-label="Categories" className="forms">
          {FORMS.map((form, index) => (
            <CategoryForm
              key={form.category}
              {...form}
              inputRef={index === 0 ? firstInput : undefined}
            />
          ))}
        </section>
      )}

      {present.length > 1 ? (
        <ErrorPanel message={`Specify exactly one category: ${CATEGORIES.join(", ")}.`} />
      ) : present.length === 1 ? (
        <ResultPanel category={present[0]!} input={inputFor(present[0]!)} />
      ) : (
        <section>
          <h2>Examples</h2>
          <ul>
            {EXAMPLES.map((example) => (
              <li key={example.label}>
                <a href={`${BASE_PATH}/?${example.category}=${encodeURIComponent(example.value)}`}>
                  {example.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function CategoryForm({
  category,
  label,
  placeholder,
  inputRef,
  defaultValue,
}: {
  category: Category;
  label: string;
  placeholder: string;
  inputRef?: React.RefObject<HTMLInputElement | null> | undefined;
  defaultValue?: string | undefined;
}) {
  return (
    <form action={`${BASE_PATH}/`} method="get" aria-label={label}>
      <label htmlFor={category}>{label}</label>
      <div>
        <input
          id={category}
          name={category}
          placeholder={placeholder}
          defaultValue={defaultValue}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          inputMode={category === "integer" ? "numeric" : "text"}
          ref={inputRef}
        />
        <button type="submit" aria-label={`Show ${label}`}>
          Show
        </button>
      </div>
    </form>
  );
}

function ResultPanel({ category, input }: { category: Category; input: string }) {
  const [asyncResult, setAsyncResult] = useState<Described | null>(null);
  const needsAsync =
    category === "integer" ||
    category === "kanji" ||
    category === "unicode" ||
    category === "emoji";

  useEffect(() => {
    if (!needsAsync) return;
    let cancelled = false;
    setAsyncResult(null);
    const finish = (result: Described) => {
      if (!cancelled) setAsyncResult(result);
    };
    if (category === "integer") {
      // Factorization runs in a Web Worker so a hard input cannot freeze
      // the page; fall back to a lazy main-thread import if Workers fail.
      let worker: Worker | null = null;
      try {
        worker = new Worker(new URL("./integer-worker.ts", import.meta.url), { type: "module" });
        worker.addEventListener("message", (event: MessageEvent<Described>) => finish(event.data));
        worker.addEventListener("error", () => {
          worker?.terminate();
          void import("./integer-rows")
            .then((m) => finish(m.describeInteger(input)))
            .catch(() =>
              finish({ ok: false, error: "Failed to load the integer module. Reload the page." }),
            );
        });
        // Worker.postMessage has no targetOrigin parameter.
        // oxlint-disable-next-line unicorn/require-post-message-target-origin
        worker.postMessage(input);
      } catch {
        void import("./integer-rows")
          .then((m) => finish(m.describeInteger(input)))
          .catch(() =>
            finish({ ok: false, error: "Failed to load the integer module. Reload the page." }),
          );
      }
      return () => {
        cancelled = true;
        worker?.terminate();
      };
    }
    void (async () => {
      try {
        const [{ unicodeName }, { unicodeClasses }, { emojiName }] = await Promise.all([
          import("@wikinder/domain/unicode-names"),
          import("@wikinder/domain/unicode-classes"),
          import("@wikinder/domain/emoji-names"),
        ]);
        if (category === "kanji") {
          const { parseKanji } = await import("@wikinder/domain/kanji");
          const result = parseKanji(input);
          finish(result.ok ? describeKanji(result.value, unicodeName, unicodeClasses) : result);
        } else {
          finish(describe(category, input, unicodeName, unicodeClasses, emojiName));
        }
      } catch {
        finish({ ok: false, error: "Failed to load data modules. Reload the page." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [category, input, needsAsync]);

  const result = needsAsync
    ? asyncResult
    : describe(
        category,
        input,
        () => null,
        () => null,
        () => null,
      );
  useEffect(() => {
    if (result?.ok) document.title = `${result.documentTitle} | Data`;
  }, [result]);
  useEffect(() => {
    // Typeset TeX rows with MathJax (Euler font extension) once loaded;
    // retry briefly because the CDN script loads asynchronously.
    let cancelled = false;
    let attempts = 0;
    const typeset = () => {
      if (cancelled) return;
      const mathJax = (
        window as unknown as {
          MathJax?: { typesetPromise?: () => Promise<void>; startup?: { promise?: Promise<void> } };
        }
      ).MathJax;
      if (mathJax?.typesetPromise) {
        void (mathJax.startup?.promise ?? Promise.resolve())
          .then(() => mathJax.typesetPromise?.())
          .catch(() => undefined);
      } else if (attempts < 50) {
        attempts += 1;
        setTimeout(typeset, 200);
      }
    };
    typeset();
    return () => {
      cancelled = true;
    };
  }, [result]);
  if (result === null)
    return (
      <section aria-live="polite">
        <h2>Computing…</h2>
      </section>
    );
  if (!result.ok) return <ErrorPanel message={result.error} />;
  const pods = groupIntoPods(category, result.rows);
  return (
    <section aria-live="polite">
      <h2>{result.title}</h2>
      <section className="pod" aria-label="Input interpretation">
        <h3>Input interpretation</h3>
        {result.interpretation.includes("\n") ? (
          <pre>{result.interpretation}</pre>
        ) : (
          <p className="interpretation">{result.interpretation}</p>
        )}
        {result.swatch ? (
          <div
            className="swatch"
            style={{ backgroundColor: result.swatch }}
            aria-label={`Color swatch ${result.swatch}`}
          />
        ) : null}
      </section>
      {result.moveLinks && result.moveLinks.length > 0 ? (
        <section className="pod" aria-label="Legal moves">
          <h3>Legal moves</h3>
          <ul className="move-links">
            {result.moveLinks.map(({ move, canonical, japanese }) => (
              <li key={move}>
                <a href={`${BASE_PATH}/?${category}=${encodeURIComponent(canonical)}`}>
                  {japanese ? `${japanese} (${move})` : move}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {(() => {
        const related = relatedLinks(category, result.canonicalQueryValue);
        return related.length > 0 ? (
          <section className="pod" aria-label="Related">
            <h3>Related</h3>
            <ul className="move-links">
              {related.map(({ label, value, category: linkCategory }) => (
                <li key={label}>
                  <a
                    href={`${BASE_PATH}/?${linkCategory ?? category}=${encodeURIComponent(value)}`}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })()}
      {pods.map((pod) => (
        <section key={pod.title} className="pod" aria-label={pod.title}>
          <h3>{pod.title}</h3>
          <table>
            <caption>{pod.title}</caption>
            <tbody>
              {pod.rows.map(([name, value]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>
                    {value.includes("\n") ? (
                      <pre>{value}</pre>
                    ) : (
                      (mathTexForRow(name, value) ?? value)
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </section>
  );
}


/** TeX rendering (MathJax, Euler font) for formula-like rows. */
function mathTexForRow(name: string, value: string): string | null {
  if (name === "Prime factorization" && /^[0-9^ ×]+$/.test(value)) {
    const tex = value
      .replace(/\^(\d+)/g, "^{$1}")
      .replaceAll("×", "\\times");
    return `\\(${tex}\\)`;
  }
  if (name.startsWith("Abundancy index")) {
    const m = /^(\d+)\/(\d+)$/.exec(value);
    if (m) return `\\(\\frac{${m[1]}}{${m[2]}}\\)`;
  }
  if (name === "Zeckendorf representation" && /^[0-9 +]+$/.test(value)) {
    return `\\(${value.replaceAll("+", "+")}\\)`;
  }
  return null;
}

/** Neighbouring values as links, Wolfram Alpha "related" style. */
function relatedLinks(
  category: Category,
  canonical: string,
): readonly { label: string; value: string; category?: Category }[] {
  try {
    switch (category) {
      case "integer": {
        const n = BigInt(canonical);
        const links = [
          { label: `${n - 1n}`, value: `${n - 1n}` },
          { label: `${n + 1n}`, value: `${n + 1n}` },
          { label: `2n = ${2n * n}`, value: `${2n * n}` },
        ];
        if (canonical.replace("-", "").length <= 20)
          links.push({ label: `n² = ${n * n}`, value: `${n * n}` });
        if (n !== 0n) links.push({ label: `-n = ${-n}`, value: `${-n}` });
        return links;
      }
      case "date": {
        const base = new Date(`${canonical}T00:00:00Z`);
        if (Number.isNaN(base.getTime())) return [];
        const shift = (days: number) => {
          const d = new Date(base.getTime() + days * 86_400_000);
          return d.toISOString().slice(0, 10);
        };
        return [
          { label: `previous day ${shift(-1)}`, value: shift(-1) },
          { label: `next day ${shift(1)}`, value: shift(1) },
          { label: `one week later ${shift(7)}`, value: shift(7) },
          { label: `one year later ${shift(365)}`, value: shift(365) },
          { label: `one year earlier ${shift(-365)}`, value: shift(-365) },
        ];
      }
      case "unicode": {
        const cp = Number.parseInt(canonical, 16);
        if (!Number.isInteger(cp)) return [];
        const links: { label: string; value: string; category?: Category }[] = [cp - 1, cp + 1]
          .filter((v) => v >= 0 && v <= 0x10ffff)
          .map((v) => {
            const hex = v.toString(16).toUpperCase();
            return { label: `U+${hex}`, value: hex };
          });
        const isCjk =
          (cp >= 0x3400 && cp <= 0x4dbf) ||
          (cp >= 0x4e00 && cp <= 0x9fff) ||
          (cp >= 0x20000 && cp <= 0x2fa1f) ||
          (cp >= 0x30000 && cp <= 0x323af);
        if (isCjk)
          links.push({
            label: `Kanji ${String.fromCodePoint(cp)}`,
            value: String.fromCodePoint(cp),
            category: "kanji",
          });
        return links;
      }
      case "color": {
        const m = /^#([0-9a-f]{6})$/i.exec(canonical);
        if (!m) return [];
        const v = Number.parseInt(m[1]!, 16);
        const inv = `#${(0xffffff ^ v).toString(16).padStart(6, "0")}`;
        const [r, g, b] = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        const gray = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
        const grayHex = `#${gray.toString(16).padStart(2, "0").repeat(3)}`;
        // HSL hue rotation by 180 degrees for the complementary color.
        const max = Math.max(r, g, b) / 255;
        const min = Math.min(r, g, b) / 255;
        const l = (max + min) / 2;
        const d = max - min;
        const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
        let hue = 0;
        if (d !== 0) {
          if (max === r / 255) hue = ((g - b) / 255 / d) % 6;
          else if (max === g / 255) hue = (b - r) / 255 / d + 2;
          else hue = (r - g) / 255 / d + 4;
          hue = (hue * 60 + 360) % 360;
        }
        const compHue = (hue + 180) % 360;
        const c = (1 - Math.abs(2 * l - 1)) * sat;
        const x = c * (1 - Math.abs(((compHue / 60) % 2) - 1));
        const mm = l - c / 2;
        const seg = Math.floor(compHue / 60) % 6;
        const rgb = [
          [c, x, 0],
          [x, c, 0],
          [0, c, x],
          [0, x, c],
          [x, 0, c],
          [c, 0, x],
        ][seg]!.map((ch) => Math.round((ch + mm) * 255));
        const comp = `#${rgb.map((ch) => ch.toString(16).padStart(2, "0")).join("")}`;
        return [
          { label: `complementary ${comp}`, value: comp },
          { label: `inverse ${inv}`, value: inv },
          { label: `grayscale ${grayHex}`, value: grayHex },
        ];
      }
      case "chess":
        return [
          {
            label: "initial position",
            value: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
          },
        ];
      case "shogi":
        return [
          {
            label: "initial position",
            value: "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1",
          },
        ];
      case "kanji":
      case "emoji": {
        const cp = canonical.codePointAt(0);
        if (cp === undefined) return [];
        const hex = cp.toString(16).toUpperCase();
        return [{ label: `Unicode U+${hex}`, value: hex, category: "unicode" }];
      }
      default:
        return [];
    }
  } catch {
    return [];
  }
}

/**
 * Wolfram Alpha-style structure: the input interpretation first, then
 * results grouped into meaningful pods. Row names not listed for a
 * category fall into a trailing "Properties" pod, so new rows never
 * disappear when the domain grows.
 */
const POD_GROUPS: Record<Category, readonly (readonly [string, readonly string[]])[]> = {
  integer: [
    [
      "Prime factorization",
      [
        "Prime factors",
        "Factorization method",
        "Primality",
        "Primality method",
        "Previous prime",
        "Next prime",
        "Prime gap below",
        "Prime gap above",
        "Twin prime pair index",
      ],
    ],
    ["Classifications", ["Classifications", "Amicable partner", "Abundance"]],
    [
      "Divisors",
      ["Divisor count", "Divisor sum", "Divisor median", "Euler totient", "Möbius", "Divisors"],
    ],
    [
      "Representations",
      [
        "Binary",
        "Octal",
        "Hexadecimal",
        "Bit length",
        "Popcount",
        "Trailing zero bits",
        "Hexadecimal digits",
        "Hexadecimal digit sum",
        "Decimal digits",
        "Digit sum",
        "Digit product",
        "Alternating digit sum",
        "Digital root",
        "Roman numeral",
        "Additive persistence",
        "Multiplicative persistence",
        "Nearest square",
      ],
    ],
    [
      "Prime counting",
      ["pi(x) exact", "pi(x) approx x/ln x", "pi(x) / (x/ln x)", "pi(x) approx x/(ln x - 1)"],
    ],
    [
      "Sequences",
      ["Collatz steps to 1", "Collatz peak", "Goldbach partitions", "Goldbach first / last"],
    ],
  ],
  date: [
    [
      "Calendar",
      [
        "Weekday",
        "Weekend",
        "Month",
        "Leap year",
        "Day of year",
        "Ordinal date",
        "Days in month",
        "Quarter",
        "Week of month",
        "Century",
        "Days remaining in month",
        "Days remaining in year",
        "Previous day",
        "Next day",
      ],
    ],
    [
      "Japanese calendar",
      [
        "Japanese holiday",
        "Japanese era",
        "Sexagenary year (干支)",
        "Sexagenary day (干支)",
        "Lunar date (旧暦)",
        "Solar term (二十四節気)",
      ],
    ],
    [
      "Day counts",
      [
        "Unix epoch days",
        "Julian day number",
        "Julian date (00:00 UTC)",
        "Julian date (12:00 UTC)",
        "Modified Julian day",
        "Rata Die",
        "Days since 2000-01-01",
      ],
    ],
    ["ISO week", ["ISO week date", "ISO weeks in year"]],
    [
      "Other calendars and serials",
      [
        "Nth weekday of month",
        "Last such weekday of month",
        "Easter Sunday (Western)",
        "Orthodox Easter",
        "Julian calendar date",
        "Gregorian–Julian difference",
        "Unix timestamp (00:00 UTC)",
        "Excel serial (1900 system)",
        "GPS week / day",
      ],
    ],
  ],
  color: [
    [
      "Color spaces",
      [
        "RGB",
        "RGB percent",
        "HSL",
        "HSV",
        "XYZ (D65)",
        "Lab (D65)",
        "LCh (D65)",
        "CMYK",
        "HWB",
        "Oklab",
        "Oklch",
        "YIQ",
        "YCbCr",
      ],
    ],
    [
      "Tints, shades, tones",
      ["Tints (25/50/75% white)", "Shades (25/50/75% black)", "Tones (25/50/75% gray)"],
    ],
    [
      "Harmonies",
      [
        "Inverted",
        "Complementary",
        "Analogous",
        "Split complementary",
        "Triadic",
        "Tetradic",
        "Grayscale (same luminance)",
      ],
    ],
    [
      "Contrast and accessibility",
      [
        "Relative luminance",
        "Contrast with black",
        "Contrast with white",
        "WCAG on black",
        "WCAG on white",
        "Protanopia simulation",
        "Deuteranopia simulation",
        "Tritanopia simulation",
        "Achromatopsia simulation",
      ],
    ],
    ["Nearest colors", ["Nearest named color", "Nearest ANSI 256", "Nearest web-safe"]],
  ],
  unicode: [
    ["Character", ["Character", "Name", "Code point", "Plane", "Block", "Block range"]],
    [
      "Classification",
      [
        "Category",
        "Script",
        "Properties",
        "Unicode age",
        "Bidirectional class",
        "Canonical combining class",
        "Kanji",
        "Emoji",
        "Assigned",
        "Uppercase",
        "Lowercase",
        "Previous code point",
        "Next code point",
      ],
    ],
    [
      "Encoding",
      [
        "UTF-8",
        "UTF-16",
        "UTF-32",
        "HTML entity",
        "Percent-encoded",
        "JavaScript escape",
        "CSS escape",
        "Decimal entity",
        "Python escape",
        "Rust escape",
        "Go escape",
        "Code point (binary)",
        "Code point (octal)",
      ],
    ],
    ["Normalization", ["NFC", "NFD", "NFKC", "NFKD"]],
  ],
  kanji: [
    ["Character", ["Character", "Name", "Code point", "Plane", "Block", "Block range"]],
    ["Readings", ["On readings", "Kun readings", "Japanese readings"]],
    [
      "Classification",
      [
        "CJK block",
        "In Unihan table",
        "Radical",
        "Total strokes",
        "Joyo kanji",
        "Joyo kanji since",
        "Grade level",
        "Category",
        "Script",
        "Properties",
        "Unicode age",
        "Bidirectional class",
        "Canonical combining class",
      ],
    ],
    [
      "Variants",
      [
        "Traditional variants (旧字体)",
        "Simplified variants",
        "Semantic variants (異体字)",
        "Z variants",
      ],
    ],
    [
      "Encoding",
      [
        "UTF-8",
        "UTF-16",
        "UTF-32",
        "HTML entity",
        "Percent-encoded",
        "JavaScript escape",
        "CSS escape",
        "Decimal entity",
        "Python escape",
        "Rust escape",
        "Go escape",
        "Code point (binary)",
        "Code point (octal)",
      ],
    ],
    ["Normalization", ["NFC", "NFD", "NFKC", "NFKD"]],
  ],
  emoji: [
    ["Name", ["CLDR name", "Qualification", "CLDR group"]],
    [
      "Composition",
      [
        "Code points",
        "Code point count",
        "Grapheme clusters",
        "UTF-8 bytes",
        "UTF-16 units",
        "ZWJ sequence",
        "Skin tone modifier",
        "Variation selector",
        "Flag",
        "Flag country code",
        "Keycap",
        "Keycap base",
        "Tag flag",
        "Tag subdivision",
        "ZWJ components",
        "Default emoji presentation",
      ],
    ],
    ["Variations", ["Skin tone variations"]],
  ],
  chess: [
    [
      "Position",
      [
        "Side to move",
        "Status",
        "Board",
        "Canonical FEN",
        "Castling",
        "En passant",
        "Halfmove clock",
        "Fullmove number",
        "White king in check",
        "Black king in check",
      ],
    ],
    ["Legal moves", ["Legal moves", "Legal move list (UCI)"]],
    ["Material", ["Material (white)", "Material (black)", "Material balance (white - black)"]],
    [
      "Symmetry and hash",
      ["File-mirror symmetric", "Rotation + color-swap symmetric", "Zobrist hash"],
    ],
  ],
  shogi: [
    [
      "Position",
      [
        "Side to move",
        "Status",
        "Board",
        "Canonical SFEN",
        "Move number",
        "Hands",
        "Promoted on board",
        "Sente king in check",
        "Gote king in check",
      ],
    ],
    ["Legal moves", ["Legal moves", "Legal move list (USI)"]],
    ["Material", ["Material (sente)", "Material (gote)", "Material balance (sente - gote)"]],
    ["Symmetry and hash", ["Rotation symmetric", "Position hash"]],
  ],
};

function groupIntoPods(
  category: Category,
  rows: readonly Row[],
): readonly { title: string; rows: readonly Row[] }[] {
  const remaining = new Map(rows);
  const pods: { title: string; rows: Row[] }[] = [];
  for (const [title, names] of POD_GROUPS[category]) {
    const podRows: Row[] = [];
    for (const name of names) {
      const value = remaining.get(name);
      if (value !== undefined) {
        podRows.push([name, value]);
        remaining.delete(name);
      }
    }
    // Component and piece-count rows are generated per input.
    for (const [name, value] of Array.from(remaining)) {
      if (
        (title === "Composition" && name.startsWith("Component ")) ||
        (title === "Material" && name.startsWith("Pieces "))
      ) {
        podRows.push([name, value]);
        remaining.delete(name);
      }
    }
    if (podRows.length > 0) pods.push({ title, rows: podRows });
  }
  const rest = [...remaining].filter(([name]) => name !== "Canonical");
  if (rest.length > 0) pods.push({ title: "Properties", rows: rest });
  return pods;
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <section role="alert" className="error">
      <h2>Invalid input</h2>
      <p>{message}</p>
    </section>
  );
}

type NameOf = (codePoint: number) => string | null;
type ClassesOf = (codePoint: number) => {
  bidiClass: string;
  combiningClass: number;
  age: string | null;
  block: { name: string; start: number; end: number; size: number; offset: number } | null;
} | null;
type EmojiNameOf = (
  codePoints: readonly number[],
) => { cldrName: string; status: string; group: string; subgroup: string } | null;

function describe(
  category: Category,
  input: string,
  nameOf: NameOf,
  classesOf: ClassesOf,
  emojiNameOf: EmojiNameOf,
): Described {
  switch (category) {
    case "integer":
    case "kanji":
      // Handled asynchronously in ResultPanel (Worker / lazy data chunks).
      return { ok: false, error: "Computing…" };
    case "date": {
      const result = parseDate(input);
      if (!result.ok) return result;
      const d = result.value;
      return {
        ok: true,
        title: `Date ${d.canonical}`,
        interpretation: `${d.weekday}, ${d.monthName} ${d.day}, ${d.year}`,
        documentTitle: `${d.canonical} (${d.weekday})`,
        canonicalQueryValue: d.canonical,
        rows: [
          ["Canonical", d.canonical],
          ["Weekday", d.weekday],
          ["Weekend", String(d.isWeekend)],
          ["Japanese holiday", d.japaneseHoliday ?? "none"],
          ["Japanese era", d.japaneseEra ?? "out of range"],
          ["Sexagenary year (干支)", d.sexagenaryYear],
          ["Sexagenary day (干支)", d.sexagenaryDay],
          ["Lunar date (旧暦)", d.lunarDate ?? "out of range"],
          [
            "Solar term (二十四節気)",
            d.solarTerm === null
              ? "out of range"
              : `${d.solarTerm.current} (${d.solarTerm.currentDate}, ${d.solarTerm.daysSinceCurrent} days ago), next ${d.solarTerm.next} (${d.solarTerm.nextDate})`,
          ],
          ["Week of month", String(d.weekOfMonth)],
          ["Century", String(d.century)],
          ["Month", d.monthName],
          ["Leap year", String(d.isLeapYear)],
          ["Leap day", String(d.isLeapDay)],
          ["Day of year", `${d.dayOfYear} / ${d.daysInYear}`],
          ["Ordinal date", d.ordinalDate],
          ["Days in month", String(d.daysInMonth)],
          ["Quarter", `Q${d.quarter}`],
          ["Days remaining in month", String(d.daysRemainingInMonth)],
          ["Days remaining in year", String(d.daysRemainingInYear)],
          ["Previous day", d.previousDay],
          ["Next day", d.nextDay],
          ["Unix epoch days", String(d.epochDays)],
          ["Julian day number", String(d.julianDayNumber)],
          ["Julian date (00:00 UTC)", String(d.julianDateMidnight)],
          ["Julian date (12:00 UTC)", String(d.julianDateNoon)],
          ["Days since 2000-01-01", String(d.daysSince2000)],
          ["Modified Julian day", String(d.modifiedJulianDay)],
          ["Rata Die", String(d.rataDie)],
          ["ISO weeks in year", String(d.isoWeeksInYear)],
          ["ISO week date", d.isoWeekDate],
          ["ISO week", `${d.isoWeekYear}-W${String(d.isoWeek).padStart(2, "0")}`],
          ["ISO weekday", String(d.isoWeekday)],
          ["Days since 0001-01-01", String(d.daysSinceYearOne)],
          ["Days since year start", String(d.daysSinceYearStart)],
          ["Nth weekday of month", d.nthWeekdayOfMonth],
          ["Last such weekday of month", String(d.isLastWeekdayOfMonth)],
          ["Easter Sunday (Western)", d.easterSunday],
          ["Orthodox Easter", d.orthodoxEaster],
          ["Julian calendar date", d.julianCalendarDate],
          ["Gregorian–Julian difference", `${d.gregorianJulianDifference} days`],
          ["Unix timestamp (00:00 UTC)", String(d.unixTimestampMidnightUtc)],
          [
            "Excel serial (1900 system)",
            d.excelSerial === null ? "before 1900" : String(d.excelSerial),
          ],
          ["GPS week / day", `${d.gpsWeek} / ${d.gpsDayOfWeek}`],
          ["Zodiac animal", d.zodiacAnimal],
          ["Zodiac sign", d.zodiacSign],
          ["Season (northern hemisphere)", d.season],
          ["Friday the 13th", String(d.isFriday13th)],
          ["Next Friday the 13th", `${d.nextFriday13th} (in ${d.daysUntilNextFriday13th} days)`],
          ["Moon age (approx)", `${d.moonAgeApprox.toFixed(1)} days`],
          ["Moon illumination (approx)", `${(d.moonIlluminationApprox * 100).toFixed(1)}%`],
          ["Islamic calendar", d.otherCalendars.islamic ?? "out of range"],
          ["Hebrew calendar", d.otherCalendars.hebrew ?? "out of range"],
          ["Persian calendar", d.otherCalendars.persian ?? "out of range"],
          ["Buddhist calendar", d.otherCalendars.buddhist ?? "out of range"],
          ["Indian national calendar", d.otherCalendars.indian ?? "out of range"],
          ["Coptic calendar", d.otherCalendars.coptic ?? "out of range"],
          ["Ethiopic calendar", d.otherCalendars.ethiopic ?? "out of range"],
        ],
      };
    }
    case "color": {
      const result = parseColor(input);
      if (!result.ok) return result;
      const d = result.value;
      return {
        ok: true,
        title: `Color ${d.canonical}`,
        interpretation: `${d.canonical} (${d.nearestNamedColor.name})`,
        documentTitle: `${d.canonical} ${d.nearestNamedColor.name}`,
        canonicalQueryValue: d.hex,
        swatch: d.canonical,
        rows: [
          ["Canonical", d.canonical],
          ["RGB", `${d.rgb.red}, ${d.rgb.green}, ${d.rgb.blue}`],
          ["CSS rgb()", `rgb(${d.rgb.red} ${d.rgb.green} ${d.rgb.blue})`],
          [
            "CSS hsl()",
            `hsl(${format(d.hsl.hue)} ${formatPercent(d.hsl.saturation)} ${formatPercent(d.hsl.lightness)})`,
          ],
          ["Hex with alpha (opaque)", `#${d.hex}FF`],
          ["Short hex", shortHex(d.hex)],
          [
            "HSL",
            `${format(d.hsl.hue)}°, ${formatPercent(d.hsl.saturation)}, ${formatPercent(d.hsl.lightness)}`,
          ],
          [
            "HSV",
            `${format(d.hsv.hue)}°, ${formatPercent(d.hsv.saturation)}, ${formatPercent(d.hsv.value)}`,
          ],
          ["XYZ (D65)", `${format(d.xyz.x, 4)}, ${format(d.xyz.y, 4)}, ${format(d.xyz.z, 4)}`],
          ["Lab (D65)", `${format(d.lab.l)}, ${format(d.lab.a)}, ${format(d.lab.b)}`],
          ["LCh (D65)", `${format(d.lch.l)}, ${format(d.lch.c)}, ${format(d.lch.h)}°`],
          ["Relative luminance", format(d.relativeLuminance, 6)],
          ["Contrast with black", `${format(d.contrastWithBlack, 3)}:1`],
          ["Contrast with white", `${format(d.contrastWithWhite, 3)}:1`],
          ["Inverted", d.inverted],
          ["Complementary", d.complementary],
          ["Analogous", d.harmonies.analogous.join(", ")],
          ["Split complementary", d.harmonies.splitComplementary.join(", ")],
          ["Triadic", d.harmonies.triadic.join(", ")],
          ["Tetradic", d.harmonies.tetradic.join(", ")],
          [
            "WCAG on black",
            `AA large ${d.wcag.onBlack.aaLarge}, AA ${d.wcag.onBlack.aa}, AAA ${d.wcag.onBlack.aaa}`,
          ],
          [
            "WCAG on white",
            `AA large ${d.wcag.onWhite.aaLarge}, AA ${d.wcag.onWhite.aa}, AAA ${d.wcag.onWhite.aaa}`,
          ],
          [
            "CMYK",
            [d.cmyk.cyan, d.cmyk.magenta, d.cmyk.yellow, d.cmyk.key].map(formatPercent).join(", "),
          ],
          ["Grayscale (same luminance)", d.grayscale],
          [
            "HWB",
            `${format(d.hwb.hue)}°, ${formatPercent(d.hwb.whiteness)}, ${formatPercent(d.hwb.blackness)}`,
          ],
          ["Oklab", `${format(d.oklab.l, 4)}, ${format(d.oklab.a, 4)}, ${format(d.oklab.b, 4)}`],
          ["Oklch", `${format(d.oklch.l, 4)}, ${format(d.oklch.c, 4)}, ${format(d.oklch.h)}°`],
          ["Nearest ANSI 256", String(d.ansi256)],
          [
            "Nearest named color",
            `${d.nearestNamedColor.name} #${d.nearestNamedColor.hex} (ΔE ${format(d.nearestNamedColor.deltaE)})`,
          ],
          ["Protanopia simulation", d.colorVision.protanopia],
          ["Deuteranopia simulation", d.colorVision.deuteranopia],
          ["Tritanopia simulation", d.colorVision.tritanopia],
          ["Achromatopsia simulation", d.colorVision.achromatopsia],
          ["RGB percent", d.rgbPercent.map((v) => `${format(v)}%`).join(", ")],
          ["YIQ", `${format(d.yiq.y)}, ${format(d.yiq.i)}, ${format(d.yiq.q)}`],
          ["YCbCr", `${format(d.ycbcr.y)}, ${format(d.ycbcr.cb)}, ${format(d.ycbcr.cr)}`],
          ["Tints (25/50/75% white)", d.tints.join(", ")],
          ["Shades (25/50/75% black)", d.shades.join(", ")],
          ["Tones (25/50/75% gray)", d.tones.join(", ")],
          ["Nearest web-safe", `${d.websafe.hex}${d.websafe.exact ? " (exact)" : ""}`],
          [
            "Nearest named colors (top 3)",
            d.nearestNamedColors
              .map((c) => `${c.name} #${c.hex} (ΔE ${format(c.deltaE)})`)
              .join(", "),
          ],
          ["Hue name", d.hueName],
          ["Grayscale color", String(d.isGrayscale)],
          ["ΔE to black", format(d.deltaEBlack)],
          ["ΔE to white", format(d.deltaEWhite)],
        ],
      };
    }
    case "unicode": {
      const result = parseUnicode(input);
      if (!result.ok) return result;
      const d = result.value;
      return {
        ok: true,
        title: `Unicode ${d.character} ${d.canonical}`,
        interpretation:
          nameOf(d.codePoint) === null ? d.character : `${d.character} ${nameOf(d.codePoint)}`,
        documentTitle: `${d.character} ${d.canonical}`,
        canonicalQueryValue: d.queryValue,
        rows: unicodeRows(d, nameOf, classesOf),
      };
    }
    case "emoji": {
      const result = parseEmoji(input);
      if (!result.ok) return result;
      const d = result.value;
      const emojiEntry = emojiNameOf(d.codePoints.map((cp) => Number.parseInt(cp.slice(2), 16)));
      return {
        ok: true,
        title: emojiEntry === null ? `Emoji ${d.canonical}` : `Emoji ${d.canonical} ${emojiEntry.cldrName}`,
        interpretation: d.canonical,
        documentTitle:
          emojiEntry === null ? d.canonical : `${d.canonical} ${emojiEntry.cldrName}`,
        canonicalQueryValue: d.canonical,
        rows: [
          ...emojiNameRows(d, emojiNameOf),
          ["Code points", d.codePoints.join(" ")],
          ["Code point count", String(d.codePoints.length)],
          ["Grapheme clusters", String(d.graphemes)],
          ...d.components.map(({ codePoint, role }) => {
            const name = nameOf(Number.parseInt(codePoint.slice(2), 16));
            return [`Component ${codePoint}`, name === null ? role : `${name} (${role})`] as Row;
          }),
          ["UTF-8 bytes", String(d.utf8Bytes)],
          ["UTF-16 units", String(d.utf16Units)],
          ["ZWJ sequence", String(d.hasZwj)],
          ["Skin tone modifier", String(d.hasSkinToneModifier)],
          ["Variation selector", String(d.hasVariationSelector)],
          ["Flag", String(d.isFlag)],
          ...(d.flagCountryCode !== null ? [["Flag country code", d.flagCountryCode] as Row] : []),
          ["Keycap", String(d.isKeycap)],
          ...(d.keycapBase !== null ? [["Keycap base", d.keycapBase] as Row] : []),
          ["Tag flag", String(d.isTagFlag)],
          ...(d.tagSubdivision !== null ? [["Tag subdivision", d.tagSubdivision] as Row] : []),
          ...(d.zwjComponents.length > 0
            ? [["ZWJ components", d.zwjComponents.join(" + ")] as Row]
            : []),
          ["Default emoji presentation", String(d.defaultEmojiPresentation)],
          ["Text presentation form (VS15)", d.textPresentationForm],
          ["Emoji presentation form (VS16)", d.emojiPresentationForm],
          ["Without variation selectors", d.withoutVariationSelectors],
          ...(d.skinToneVariations.length > 0
            ? [["Skin tone variations", d.skinToneVariations.join(" ")] as Row]
            : []),
        ],
      };
    }
    case "chess": {
      const result = parseChess(input);
      if (!result.ok) return result;
      const d = result.value;
      return {
        ok: true,
        title: "Chess position",
        interpretation: d.boardDiagram,
        documentTitle: `Chess: ${d.sideToMove} to move, ${d.status}`,
        canonicalQueryValue: d.canonical,
        moveLinks: d.legalMoveSuccessors,
        rows: [
          ["Side to move", d.sideToMove],
          ["Status", d.status],
          ["Legal moves", String(d.legalMoveCount)],
          ["Legal move list (UCI)", d.legalMoves.join(" ")],
          ["Board", d.boardDiagram],
          ["Canonical FEN", d.canonical],
          ["Zobrist hash", d.zobristHash],
          ["File-mirror symmetric", String(d.symmetry.fileMirror)],
          ["Rotation + color-swap symmetric", String(d.symmetry.rotationColorSwap)],
          ["Castling", d.castling],
          ["En passant", d.enPassant],
          ["Halfmove clock", String(d.halfmoveClock)],
          ["Fullmove number", String(d.fullmoveNumber)],
          ["Material (white)", String(d.materialWhite)],
          ["Material (black)", String(d.materialBlack)],
          ["Material balance (white - black)", String(d.materialBalance)],
          ["White king in check", String(d.whiteKingInCheck)],
          ["Black king in check", String(d.blackKingInCheck)],
          ["Attacked squares (white)", String(d.attackedSquaresWhite)],
          ["Attacked squares (black)", String(d.attackedSquaresBlack)],
          ["Hanging pieces (white)", d.hangingWhite.join(", ") || "none"],
          ["Hanging pieces (black)", d.hangingBlack.join(", ") || "none"],
          [
            "Pawn structure (white)",
            `doubled ${d.pawnStructure.white.doubled}, isolated ${d.pawnStructure.white.isolated}, passed ${d.pawnStructure.white.passed}`,
          ],
          [
            "Pawn structure (black)",
            `doubled ${d.pawnStructure.black.doubled}, isolated ${d.pawnStructure.black.isolated}, passed ${d.pawnStructure.black.passed}`,
          ],
          ["Bishop pair (white)", String(d.bishopPairWhite)],
          ["Bishop pair (black)", String(d.bishopPairBlack)],
          ["Open files", d.openFiles],
          ["Half-open files (white)", d.halfOpenFilesWhite],
          ["Half-open files (black)", d.halfOpenFilesBlack],
          ["Insufficient material", String(d.insufficientMaterial)],
          [
            "Move kinds",
            `captures ${d.moveKinds.captures}, checks ${d.moveKinds.checks}, promotions ${d.moveKinds.promotions}, castling ${d.moveKinds.castling}`,
          ],
          ["Checking moves", d.checkingMoves.join(" ") || "none"],
          ["Capturing moves", d.capturingMoves.join(" ") || "none"],
          ...d.pieceCounts.map(
            ({ piece, white, black }) =>
              [`Pieces ${piece}`, `white ${white}, black ${black}`] as Row,
          ),
        ],
      };
    }
    case "shogi": {
      const result = parseShogi(input);
      if (!result.ok) return result;
      const d = result.value;
      return {
        ok: true,
        title: "Shogi position",
        interpretation: d.boardDiagram,
        documentTitle: `Shogi: ${d.sideToMove} to move, ${d.status}`,
        canonicalQueryValue: d.canonical,
        moveLinks: d.legalMoveSuccessors,
        rows: [
          ["Input kind", d.inputKind],
          ...(d.kifu === null
            ? []
            : [
                ["Moves applied", String(d.movesApplied)] as Row,
                ["Kifu (USI)", d.kifu] as Row,
                ...(d.kifuJapanese === null ? [] : [["Kifu (Japanese)", d.kifuJapanese] as Row]),
              ]),
          ["Side to move", d.sideToMove],
          ["Status", d.status],
          ["Legal moves", String(d.legalMoveCount)],
          ["Legal move list (USI)", d.legalMoves.join(" ")],
          ["Board", d.boardDiagram],
          ["Canonical SFEN", d.canonical],
          ["Position hash", d.positionHash],
          ["Rotation symmetric", String(d.rotationSymmetric)],
          ["Move number", String(d.moveNumber)],
          ["Hands", d.hands],
          ["Promoted on board", String(d.promotedOnBoard)],
          ["Material (sente)", String(d.materialSente)],
          ["Material (gote)", String(d.materialGote)],
          ["Material balance (sente - gote)", String(d.materialBalance)],
          ["Sente king in check", String(d.senteKingInCheck)],
          ["Gote king in check", String(d.goteKingInCheck)],
          ["Attacked squares (sente)", String(d.attackedSquaresSente)],
          ["Attacked squares (gote)", String(d.attackedSquaresGote)],
          ["Declaration points (sente)", `${d.declarationPointsSente} / 28`],
          ["Declaration points (gote)", `${d.declarationPointsGote} / 27`],
          ["Sente king in camp", String(d.senteKingInCamp)],
          ["Gote king in camp", String(d.goteKingInCamp)],
          ["Pieces in hand (sente)", String(d.handCountSente)],
          ["Pieces in hand (gote)", String(d.handCountGote)],
          [
            "Move kinds",
            `captures ${d.moveKinds.captures}, checks ${d.moveKinds.checks}, promotions ${d.moveKinds.promotions}, drops ${d.moveKinds.drops}`,
          ],
          ["Checking moves", d.checkingMoves.join(" ") || "none"],
          ["Capturing moves", d.capturingMoves.join(" ") || "none"],
          ...d.pieceCounts.map(
            ({ piece, sente, gote }) => [`Pieces ${piece}`, `sente ${sente}, gote ${gote}`] as Row,
          ),
        ],
      };
    }
  }
}

function emojiNameRows(d: { codePoints: readonly string[] }, emojiNameOf: EmojiNameOf): Row[] {
  const entry = emojiNameOf(d.codePoints.map((cp) => Number.parseInt(cp.slice(2), 16)));
  if (entry === null) return [["CLDR name", "not in Emoji 16.0 list"]];
  return [
    ["CLDR name", entry.cldrName],
    ["Qualification", entry.status],
    ["CLDR group", `${entry.group} / ${entry.subgroup}`],
  ];
}

function unicodeRows(d: UnicodeData, nameOf: NameOf, classesOf: ClassesOf): Row[] {
  const name = nameOf(d.codePoint);
  const rows: Row[] = [
    ["Character", d.character],
    ["Name", name ?? "none"],
    ["Code point", `${d.canonical} (${d.codePoint})`],
    ["Plane", d.plane],
    ["Block", d.block],
    ["Category", `${d.category} (${d.categoryCode})`],
    ["Script", d.script],
    ["Properties", d.properties.length > 0 ? d.properties.join(", ") : "none"],
    ["UTF-8", d.utf8Bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ")],
    ["UTF-16", d.utf16Units.map((u) => u.toString(16).padStart(4, "0")).join(" ")],
    ["UTF-32", d.codePoint.toString(16).toUpperCase().padStart(8, "0")],
    ["HTML entity", d.htmlEntity],
    ["Percent-encoded", d.percentEncoded],
    ["JavaScript escape", `\\u{${d.codePoint.toString(16).toUpperCase()}}`],
    ["CSS escape", `\\${d.codePoint.toString(16).toUpperCase()} `],
    ["Kanji", String(d.isKanji)],
    ["Emoji", String(d.isEmoji)],
    ["Uppercase", d.uppercase],
    ["Lowercase", d.lowercase],
    ["NFC", d.normalization.nfc.join(" ")],
    ["NFD", d.normalization.nfd.join(" ")],
    ["NFKC", d.normalization.nfkc.join(" ")],
    ["NFKD", d.normalization.nfkd.join(" ")],
    ["Decimal entity", d.decimalEntity],
    ["Python escape", d.pythonEscape],
    ["Rust escape", d.rustEscape],
    ["Go escape", d.goEscape],
    ["Code point (binary)", d.codePointBinary],
    ["Code point (octal)", d.codePointOctal],
    ["Assigned", String(d.isAssigned)],
    ["Printable", String(d.isPrintable)],
    ["Previous code point", d.previousCodePoint ?? "none"],
    ["Next code point", d.nextCodePoint ?? "none"],
  ];
  const classes = classesOf(d.codePoint);
  if (classes !== null) {
    rows.push(["Bidirectional class", classes.bidiClass]);
    rows.push(["Canonical combining class", String(classes.combiningClass)]);
    rows.push(["Unicode age", classes.age ?? "unassigned"]);
    if (classes.block !== null) {
      rows.push([
        "Block range",
        `${classes.block.name} ${formatCodePoint(classes.block.start)}–${formatCodePoint(classes.block.end)} (${classes.block.size} code points, offset ${classes.block.offset})`,
      ]);
    }
  }
  return rows;
}

function describeKanji(d: KanjiData, nameOf: NameOf, classesOf: ClassesOf): Described {
  const rows = unicodeRows(d, nameOf, classesOf);
  rows.push(["CJK block", d.cjkBlock]);
  rows.push(["In Unihan table", String(d.inUnihanTable)]);
  rows.push(["Reading count", `on ${d.onReadings.length}, kun ${d.kunReadings.length}`]);
  rows.push([
    "Variant count",
    `traditional ${d.traditionalVariants.length}, simplified ${d.simplifiedVariants.length}, semantic ${d.semanticVariants.length}, z ${d.zVariants.length}`,
  ]);
  if (d.onReadings.length > 0) rows.push(["On readings", d.onReadings.join(", ")]);
  if (d.kunReadings.length > 0) rows.push(["Kun readings", d.kunReadings.join(", ")]);
  if (d.japaneseReadings !== null) rows.push(["Japanese readings", d.japaneseReadings]);
  if (d.radical !== null)
    rows.push([
      "Radical",
      `${d.radicalCharacter ?? ""} ${d.radical} (+${d.residualStrokes ?? 0} residual strokes)`,
    ]);
  if (d.totalStrokes !== null) rows.push(["Total strokes", String(d.totalStrokes)]);
  if (d.joyoYear !== null) rows.push(["Joyo kanji since", String(d.joyoYear)]);
  if (d.gradeLevel !== null)
    rows.push(["Grade level", `${d.gradeLevel}${d.gradeLabel ? ` (${d.gradeLabel})` : ""}`]);
  rows.push(["Joyo kanji", String(d.isJoyo)]);
  if (d.traditionalVariants.length > 0)
    rows.push(["Traditional variants (旧字体)", d.traditionalVariants.join(", ")]);
  if (d.simplifiedVariants.length > 0)
    rows.push(["Simplified variants", d.simplifiedVariants.join(", ")]);
  if (d.semanticVariants.length > 0)
    rows.push(["Semantic variants (異体字)", d.semanticVariants.join(", ")]);
  if (d.zVariants.length > 0) rows.push(["Z variants", d.zVariants.join(", ")]);
  return {
    ok: true,
    title: `Kanji ${d.character} ${d.canonical}`,
    interpretation: d.character,
    documentTitle: `${d.character} ${d.canonical}`,
    canonicalQueryValue: d.character,
    rows,
  };
}

function format(value: number, digits = 2): string {
  return Number(value.toFixed(digits)).toString();
}

function formatPercent(value: number): string {
  return `${format(value * 100)}%`;
}

/** #RRGGBB shortened to #RGB when each pair repeats, else "none". */
function shortHex(hex: string): string {
  const pairs = [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)];
  return pairs.every((pair) => pair[0] === pair[1])
    ? `#${pairs.map((pair) => pair[0]).join("")}`
    : "none";
}

function formatCodePoint(codePoint: number): string {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
}
