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
import type { Described, Row } from "./number-rows";
import { useSearchParams } from "next/navigation";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

type Category = "number" | "date" | "color" | "unicode" | "kanji" | "emoji" | "chess" | "shogi";

const CATEGORIES: readonly Category[] = [
  "number",
  "date",
  "color",
  "unicode",
  "kanji",
  "emoji",
  "chess",
  "shogi",
];

const FORMS: readonly { category: Category; label: string; placeholder: string }[] = [
  { category: "number", label: "Integer", placeholder: "42" },
  { category: "date", label: "Date", placeholder: "1970-01-01" },
  { category: "color", label: "Color code", placeholder: "ff0000" },
  { category: "unicode", label: "Unicode character", placeholder: "U+3042" },
  { category: "kanji", label: "Kanji", placeholder: "漢" },
  { category: "emoji", label: "Emoji", placeholder: "🍣" },
  {
    category: "chess",
    label: "Chess position (FEN)",
    placeholder: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
  {
    category: "shogi",
    label: "Shogi position (SFEN)",
    placeholder: "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1",
  },
];

const EXAMPLES: readonly string[] = [
  "/?number=42",
  "/?date=1970-01-01",
  "/?color=ff0000",
  "/?unicode=U%2B3042",
  "/?kanji=%E6%BC%A2",
  "/?emoji=%F0%9F%8D%A3",
  "/?chess=rnbqkbnr%2Fpppppppp%2F8%2F8%2F8%2F8%2FPPPPPPPP%2FRNBQKBNR%20w%20KQkq%20-%200%201",
  "/?shogi=lnsgkgsnl%2F1r5b1%2Fppppppppp%2F9%2F9%2F9%2FPPPPPPPPP%2F1B5R1%2FLNSGKGSNL%20b%20-%201",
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
  const present = CATEGORIES.filter((category) => searchParams.has(category));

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

      <section aria-label="Categories" className="forms">
        {FORMS.map((form, index) => (
          <CategoryForm
            key={form.category}
            {...form}
            inputRef={index === 0 ? firstInput : undefined}
          />
        ))}
      </section>

      {present.length > 1 ? (
        <ErrorPanel message={`Specify exactly one category: ${CATEGORIES.join(", ")}.`} />
      ) : present.length === 1 ? (
        <ResultPanel category={present[0]!} input={searchParams.get(present[0]!) ?? ""} />
      ) : (
        <section>
          <h2>Examples</h2>
          <ul>
            {EXAMPLES.map((href) => (
              <li key={href}>
                <a href={`${BASE_PATH}${href}`}>{href}</a>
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
}: {
  category: Category;
  label: string;
  placeholder: string;
  inputRef?: React.RefObject<HTMLInputElement | null> | undefined;
}) {
  return (
    <form action={`${BASE_PATH}/`} method="get" aria-label={label}>
      <label htmlFor={category}>{label}</label>
      <div>
        <input
          id={category}
          name={category}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          inputMode={category === "number" ? "numeric" : "text"}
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
    category === "number" || category === "kanji" || category === "unicode" || category === "emoji";

  useEffect(() => {
    if (!needsAsync) return;
    let cancelled = false;
    setAsyncResult(null);
    const finish = (result: Described) => {
      if (!cancelled) setAsyncResult(result);
    };
    if (category === "number") {
      // Factorization runs in a Web Worker so a hard input cannot freeze
      // the page; fall back to a lazy main-thread import if Workers fail.
      let worker: Worker | null = null;
      try {
        worker = new Worker(new URL("./number-worker.ts", import.meta.url), { type: "module" });
        worker.addEventListener("message", (event: MessageEvent<Described>) => finish(event.data));
        worker.addEventListener("error", () => {
          worker?.terminate();
          void import("./number-rows").then((m) => finish(m.describeNumber(input)));
        });
        // Worker.postMessage has no targetOrigin parameter.
        // oxlint-disable-next-line unicorn/require-post-message-target-origin
        worker.postMessage(input);
      } catch {
        void import("./number-rows").then((m) => finish(m.describeNumber(input)));
      }
      return () => {
        cancelled = true;
        worker?.terminate();
      };
    }
    void (async () => {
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
  if (result === null)
    return (
      <section aria-live="polite">
        <h2>Computing…</h2>
      </section>
    );
  if (!result.ok) return <ErrorPanel message={result.error} />;
  const canonicalHref = `${BASE_PATH}/?${category}=${encodeURIComponent(result.canonicalQueryValue)}`;
  return (
    <section aria-live="polite">
      <h2>{result.title}</h2>
      <p>
        Canonical URL: <a href={canonicalHref}>{canonicalHref}</a>
      </p>
      {result.swatch ? (
        <div
          className="swatch"
          style={{ backgroundColor: result.swatch }}
          aria-label={`Color swatch ${result.swatch}`}
        />
      ) : null}
      <table>
        <caption>{result.title}</caption>
        <tbody>
          {result.rows.map(([name, value]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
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
type ClassesOf = (codePoint: number) => { bidiClass: string; combiningClass: number } | null;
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
    case "number":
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
          ["Modified Julian day", String(d.modifiedJulianDay)],
          ["Rata Die", String(d.rataDie)],
          ["ISO weeks in year", String(d.isoWeeksInYear)],
          [
            "ISO week date",
            `${d.isoWeekYear}-W${String(d.isoWeek).padStart(2, "0")}-${d.isoWeekday}`,
          ],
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
        canonicalQueryValue: d.hex,
        swatch: d.canonical,
        rows: [
          ["Canonical", d.canonical],
          ["RGB", `${d.rgb.red}, ${d.rgb.green}, ${d.rgb.blue}`],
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
          ["Protanopia simulation", d.colorVision.protanopia],
          ["Deuteranopia simulation", d.colorVision.deuteranopia],
          ["Tritanopia simulation", d.colorVision.tritanopia],
          ["Achromatopsia simulation", d.colorVision.achromatopsia],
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
        canonicalQueryValue: d.canonical,
        rows: unicodeRows(d, nameOf, classesOf),
      };
    }
    case "emoji": {
      const result = parseEmoji(input);
      if (!result.ok) return result;
      const d = result.value;
      return {
        ok: true,
        title: `Emoji ${d.canonical}`,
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
          ["Keycap", String(d.isKeycap)],
          ["Tag flag", String(d.isTagFlag)],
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
        canonicalQueryValue: d.canonical,
        rows: [
          ["Side to move", d.sideToMove],
          ["Status", d.status],
          ["Legal moves", String(d.legalMoveCount)],
          ["Legal move list (UCI)", d.legalMoves.join(" ")],
          ["Board", d.boardDiagram],
          ["Canonical FEN", d.canonical],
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
        canonicalQueryValue: d.canonical,
        rows: [
          ["Side to move", d.sideToMove],
          ["Status", d.status],
          ["Legal moves", String(d.legalMoveCount)],
          ["Legal move list (USI)", d.legalMoves.join(" ")],
          ["Board", d.boardDiagram],
          ["Canonical SFEN", d.canonical],
          ["Rotation symmetric", String(d.rotationSymmetric)],
          ["Move number", String(d.moveNumber)],
          ["Hands", d.hands],
          ["Promoted on board", String(d.promotedOnBoard)],
          ["Material (sente)", String(d.materialSente)],
          ["Material (gote)", String(d.materialGote)],
          ["Material balance (sente - gote)", String(d.materialBalance)],
          ["Sente king in check", String(d.senteKingInCheck)],
          ["Gote king in check", String(d.goteKingInCheck)],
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
  ];
  const classes = classesOf(d.codePoint);
  if (classes !== null) {
    rows.push(["Bidirectional class", classes.bidiClass]);
    rows.push(["Canonical combining class", String(classes.combiningClass)]);
  }
  return rows;
}

function describeKanji(d: KanjiData, nameOf: NameOf, classesOf: ClassesOf): Described {
  const rows = unicodeRows(d, nameOf, classesOf);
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
  if (d.gradeLevel !== null) rows.push(["Grade level", String(d.gradeLevel)]);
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
