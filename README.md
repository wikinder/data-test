# Data

Foundational, calculable data for regular inputs.

## Categories

Exactly eight categories:

- `/?integer=42` — integer
- `/?date=1970-01-01` — calendar date
- `/?color=ff0000` — color code
- `/?unicode=3042` — Unicode character
- `/?kanji=漢` — kanji
- `/?emoji=🍣` — emoji
- `/?chess=rnbqkbnr%2Fpppppppp%2F8%2F8%2F8%2F8%2FPPPPPPPP%2FRNBQKBNR%20w%20KQkq%20-%200%201` — chess position (FEN)
- `/?shogi=lnsgkgsnl%2F1r5b1%2Fppppppppp%2F9%2F9%2F9%2FPPPPPPPPP%2F1B5R1%2FLNSGKGSNL%20b%20-%201` — shogi position (SFEN)

Exactly one category query parameter is accepted. The integer category was renamed from `number` to `integer` for strictness; legacy `?number=` URLs still resolve and show the canonical `?integer=` URL. Inputs are normalized to a canonical URL shown on the result page. Result pages use a Wolfram Alpha-style pod structure (input interpretation first, then grouped result pods), a compact wrapping list of legal-move links for chess and shogi, and related-value links (integer neighbours, date shifts, neighbouring code points, color inverse) where applicable. Formula-like rows (prime factorization, abundancy index, Zeckendorf representation) are typeset with MathJax 4.1 using the Neo Euler font extension (mathjax-euler).

### Integer

Prime factorization, primality, the neighboring primes (strictly below and above), divisor data (including the divisor list within the exact limit), exact pi(x) by sieve up to 10,000,000 with the x/ln x and x/(ln x - 1) approximations for comparison, Collatz steps and peak (up to 10^12), Goldbach partition count with first/last partitions (even, up to 10^6), the divisor median, prime gaps to the neighboring primes, the twin prime pair index (up to 10^7), bit length, popcount, trailing zero bits, hexadecimal digit count and sum, and named classifications. Classifications are shown only when the number belongs to the class: prime, probable prime, composite, semiprime, squarefree, prime power, perfect, abundant, deficient, amicable (partner shown), Smith, twin prime, cousin prime, sexy prime, Sophie Germain prime, safe prime, perfect square, perfect cube, triangular, pentagonal, hexagonal, tetrahedral, square pyramidal, pronic, Fibonacci, Lucas, Catalan, Mersenne number, Mersenne prime, Fermat number, power of two, factorial, primorial, palindrome, Harshad, narcissistic, happy, Kaprekar, evil, odious, pernicious, polite, sphenic, powerful, practical, weird, refactorable, Chen prime, Wilson prime, Wieferich prime, Wagstaff prime, Bell, Motzkin, Euclid number, Leyland, vampire, automorphic, Dudeney, Moran, frugal/economical/extravagant, palindromic prime, emirp, circular prime, multiply perfect, superperfect, regular (5-smooth), humble (7-smooth). Also shown: Zeckendorf representation and fibbinary, the periodic continued fraction of sqrt(n), prime factor aggregates (sopfr, omega, Omega, Liouville, radical), aliquot sum, abundancy index, English name, base 36, the factorial number system, digit sum/product, the alternating digit sum, n! (n <= 100), and the triangular number T_n, the sum of squares, and the primorial n#. Definitions are fixed in `packages/domain/src/integer.ts` and its tests.

Factorization is bigint-based: trial division by primes below 1000, deterministic Miller-Rabin below 2^64 (7-base set), a 16-base strong probable-prime test above 2^64, and Pollard's rho (Brent) with a budget of 5,000,000 iterations. Measured on the development VM (2026-12-26):

| Input                                              | Result                                     |  Time |
| -------------------------------------------------- | ------------------------------------------ | ----: |
| 1000000016000000063 (10^9-scale factors)           | factored                                   | 17 ms |
| 999999999926000000000693 (10^12-scale factors)     | factored                                   | 1.4 s |
| 99999999998340000000003973 (10^13-scale factors)   | factored                                   | 1.6 s |
| 9999999999994400000000000783 (10^14-scale factors) | budget exhausted, reported as not computed | 5.9 s |
| 2^127 − 1                                          | probable prime                             |  4 ms |

So balanced semiprimes up to about 10^26 factor within the budget; harder composites report "not computed" rather than guessing, while primality is still decided (deterministically below 2^64, as probable prime above). In the web app the integer computation runs in a Web Worker, so a budget-exhausting input does not freeze the page.

### Unicode, kanji, and emoji

Character names are included (35,351 stored names, front-coded in `packages/domain/src/unicode-names-data.ts`, from the Unicode Character Database 18.0.0 `DerivedName.txt`, matching the Unihan version; Hangul syllable and pattern-named range names such as CJK ideographs, Tangut, Jurchen, and small seal characters are derived algorithmically). Regenerate the table with `packages/domain/scripts/generate-unicode-names.py`, which downloads `DerivedName.txt` for the pinned Unicode version.

Kanji readings (on/kun), radical (with its Kangxi radical character), residual and total strokes, joyo year, and grade level for 13,395 ideographs with Japanese readings, from the Unihan Database (Unicode 18.0.0). Kanji variants (traditional/旧字体, simplified, semantic/異体字, and z-variants from Unihan_Variants.txt, 16,292 entries), Unicode bidirectional and canonical combining classes (UCD 18.0.0 derived tables), normalization forms (NFC/NFD/NFKC/NFKD) and case mappings, and emoji CLDR short names with qualification status and group (Emoji 16.0 emoji-test.txt, 5,042 entries) are also shown. The class, emoji-name, kanji, and unicode-name tables sit behind lazy subpaths. Copyright © 2026 Unicode, Inc., licensed under the Unicode License v3 (https://www.unicode.org/license.txt). The generated table is `packages/domain/src/kanji-data.ts`.

Both data tables sit behind the `@wikinder/domain/kanji` and `@wikinder/domain/unicode-names` subpaths and are dynamically imported, so they load only for the kanji, unicode, and emoji categories, not with the initial page.

### Date and color

Dates include Easter (Western and Orthodox computus), the Julian-calendar reading and Gregorian-Julian difference, Excel 1900-system and GPS serials, other calendars via Intl (Islamic, Hebrew, Persian, Buddhist, Indian national, Coptic, Ethiopic), the zodiac animal, the tropical zodiac sign, the meteorological season (northern hemisphere), and an approximate moon age/illumination. Dates also include the Japanese national holiday under the current rules, computed for 2022-2099 (fixed dates, Happy Mondays, the equinox formulas, substitute holidays, and citizens' holidays), the sexagenary cycle (干支) of year and day, the current and next 二十四節気 by the standard day approximation (1980-2099, can differ from the official almanac by a day), the Chinese lunar date (旧暦) and Japanese era year via Intl. Colors include YIQ and YCbCr, tints/shades/tones, the nearest web-safe color, the three nearest CSS named colors, hue name, and delta E to black/white. Colors also include hue harmonies (analogous, split-complementary, triadic, tetradic), WCAG contrast grades against black and white, and simulated appearance under protanopia, deuteranopia, and tritanopia (Machado et al. 2009 matrices at severity 1.0) and achromatopsia.

### Chess and shogi

Positions only. Shogi input is one window: an SFEN, or a kifu from the initial position in USI moves (canonical 7g7f_3c3d_8h2b+_3a2b, underscore-separated) or Japanese notation (canonical ☗7六歩☖3四歩☗2二角成☖同銀, no separator, halfwidth digits, ☗/☖ markers). Legacy forms (▲△ markers, fullwidth digits, space/slash/underscore separators) are accepted and normalized to the canonical forms; canonical URLs percent-encode as usual; the top page links readable examples of both. The board is shown as a BOD diagram including hands, and each legal move links to the resulting position (Japanese notation labels for shogi). Chess shows attacked-square counts, hanging pieces, pawn structure, bishop pairs, open/half-open files, and insufficient-material detection; shogi shows attacked-square counts and entering-king declaration points (sente /28, gote /27). Legal move counts by kind (captures, checks, promotions, castling/drops) are shown for both, together with the checking-move and capturing-move lists. Legal moves are generated in full (castling, en passant, promotion; shogi drops, nifu, forced promotion, uchifuzume), giving legal move counts, the legal move list (UCI for chess, USI for shogi), a board diagram, material scores per side and their difference (chess pawn 1, knight 3, bishop 3, rook 5, queen 9; shogi pawn 1, lance 3, knight 3, silver 5, gold 6, bishop 8, rook 10, promoted pieces counting as gold / 12 / 14, hands included), check / checkmate / stalemate status, canonical FEN/SFEN normalization (maximal empty runs, KQkq castling order, en passant kept only when capturable, SFEN hands in RBGSNLP order), and board symmetry (chess file-mirror and rotation-with-color-swap; shogi rotation with sides swapped, hands included). Illegal positions (side not to move in check, inconsistent castling or en passant fields, excess promoted pieces, nifu, dead pieces, piece totals beyond the set) are rejected.

## Development

```sh
pnpm install
pnpm dev
```

Build and serve the static export at `http://127.0.0.1:4321/`:

```sh
pnpm preview
```

## Verification

```sh
pnpm check
pnpm format:check
```

`pnpm check` runs type checking, tests, linting, and the static build through Nx. The web test target additionally drives the static export in a real Chromium over the DevTools Protocol (`apps/web/e2e/browser-check.mjs`, no extra dependencies; set `CHROME_BIN` if Chrome is not in a standard location), verifying the integer Web Worker, the lazily loaded data chunks, board diagrams, and form submission. CI (`.github/workflows/ci.yml`) is temporarily paused (manual `workflow_dispatch` only) while pushes are frequent; local `pnpm check` remains the gate. `.github/workflows/pages.yml` deploys the static export to GitHub Pages on pushes to main, building with `BASE_PATH=/<repository name>` so project-site URLs under `/<repo>/` work; accessibility includes a skip link, visible focus, table captions, labelled forms, and `/` to focus the first input.

## Invariants

- Fully static export; no server runtime is required.
- No external CDN assets, fonts, analytics, or browser API calls.
- Domain calculations are pure TypeScript functions in `packages/domain`.
- Date calculations do not depend on the local timezone.
- Factorization and primality are reported only within documented exact limits.
- Dependencies are pinned by `pnpm-lock.yaml`; `node_modules` is workspace-local.
