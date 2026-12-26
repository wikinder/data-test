import { parseInteger } from "@wikinder/domain";

export type Row = readonly [string, string];

export type Described =
  | {
      ok: true;
      title: string;
      interpretation: string;
      documentTitle: string;
      canonicalQueryValue: string;
      rows: readonly Row[];
      swatch?: string;
      /** Legal moves linking to the resulting position (chess/shogi). */
      moveLinks?: readonly {
        readonly move: string;
        readonly canonical: string;
        readonly japanese?: string;
      }[];
    }
  | { ok: false; error: string };

/**
 * Builds the integer result rows. Kept out of page.tsx so the page bundle
 * does not include the factorization code; this module is loaded by the
 * number Web Worker (and only as a fallback on the main thread).
 */
export function describeInteger(input: string): Described {
  const result = parseInteger(input);
  if (!result.ok) return result;
  const d = result.value;
  const rows: Row[] = [
    ["Canonical", d.canonical],
    ["Sign", d.sign],
    ["Parity", d.parity],
    ["Decimal digits", String(d.decimalDigits)],
    ["Digit sum", String(d.digitSum)],
    ["Digit product", String(d.digitProduct)],
    ["Alternating digit sum", String(d.alternatingDigitSum)],
    ["Digital root", String(d.digitalRoot)],
    ["Binary", d.binary],
    ["Octal", d.octal],
    ["Hexadecimal", d.hexadecimal],
    ["Bit length", String(d.bitLength)],
    ["Popcount", String(d.popcount)],
    [
      "Trailing zero bits",
      d.trailingZeroBits === null ? "none (zero)" : String(d.trailingZeroBits),
    ],
    ["Hexadecimal digits", String(d.hexadecimalDigits)],
    ["Hexadecimal digit sum", String(d.hexadecimalDigitSum)],
    ["Primality", d.primality ?? "not computed"],
    ["Previous prime", d.previousPrime?.toString() ?? "none"],
    ["Next prime", d.nextPrime?.toString() ?? "not computed within budget"],
    [
      "Prime factors",
      d.primeFactors === null
        ? "not computed: beyond the precomputed table (primes to 10^7, full factorization to 10^14) and the Pollard rho budget; general factorization at this size needs ECM / number-field-sieve class methods, not implemented in the browser"
        : d.primeFactors.length === 0
          ? "none"
          : d.primeFactors.map(({ prime, exponent }) => `${prime}^${exponent}`).join(" × "),
    ],
  ];
  rows.push(["Factorization method", d.factorizationMethod]);
  rows.push(["Primality method", d.primalityMethod]);
  if (d.primeGapBelow !== null) rows.push(["Prime gap below", d.primeGapBelow.toString()]);
  if (d.primeGapAbove !== null) rows.push(["Prime gap above", d.primeGapAbove.toString()]);
  if (d.twinPrimeIndex !== null) rows.push(["Twin prime pair index", String(d.twinPrimeIndex)]);
  if (d.classifications.length > 0) rows.push(["Classifications", d.classifications.join(", ")]);
  if (d.divisorCount !== null) rows.push(["Divisor count", d.divisorCount.toString()]);
  if (d.divisorSum !== null) rows.push(["Divisor sum", d.divisorSum.toString()]);
  if (d.totient !== null) rows.push(["Euler totient", d.totient.toString()]);
  if (d.mobius !== null) rows.push(["Möbius", String(d.mobius)]);
  if (d.abundance !== null) rows.push(["Abundance", d.abundance]);
  if (d.amicablePartner !== null) rows.push(["Amicable partner", d.amicablePartner.toString()]);
  if (d.primePi !== null) rows.push(["pi(x) exact", String(d.primePi)]);
  if (d.primePiApprox !== null) {
    rows.push(["pi(x) approx x/ln x", d.primePiApprox.toFixed(2)]);
    if (d.primePi !== null && d.primePiApprox > 0)
      rows.push(["pi(x) / (x/ln x)", (d.primePi / d.primePiApprox).toFixed(4)]);
  }
  if (d.primePiApproxLegendre !== null)
    rows.push(["pi(x) approx x/(ln x - 1)", d.primePiApproxLegendre.toFixed(2)]);
  if (d.divisorMedian !== null) rows.push(["Divisor median", String(d.divisorMedian)]);
  if (d.collatz !== null) {
    rows.push(["Collatz steps to 1", String(d.collatz.steps)]);
    rows.push(["Collatz peak", d.collatz.peak.toString()]);
  }
  if (d.goldbach !== null) {
    rows.push(["Goldbach partitions", String(d.goldbach.count)]);
    rows.push([
      "Goldbach first / last",
      `${d.goldbach.first[0]} + ${d.goldbach.first[1]} / ${d.goldbach.last[0]} + ${d.goldbach.last[1]}`,
    ]);
  }
  if (d.romanNumeral !== null) rows.push(["Roman numeral", d.romanNumeral]);
  rows.push(["Additive persistence", String(d.additivePersistence)]);
  rows.push(["Multiplicative persistence", String(d.multiplicativePersistence)]);
  rows.push([
    "Nearest square",
    `${d.nearestSquare.root}^2 = ${d.nearestSquare.square} (difference ${d.nearestSquare.difference})`,
  ]);
  if (d.zeckendorf !== null) {
    rows.push(["Zeckendorf representation", d.zeckendorf.summands.join(" + ")]);
    rows.push(["Fibbinary", d.zeckendorf.fibbinary]);
  }
  if (d.sqrtContinuedFraction !== null) {
    const cf = d.sqrtContinuedFraction;
    rows.push([
      "Continued fraction of sqrt(n)",
      `[${cf.a0}; ${cf.period.join(", ")}...] (period ${cf.period.length})`,
    ]);
  }
  if (d.primeFactorSum !== null) rows.push(["Sum of prime factors", d.primeFactorSum.toString()]);
  if (d.distinctPrimeFactors !== null)
    rows.push(["Distinct prime factors ω(n)", String(d.distinctPrimeFactors)]);
  if (d.totalPrimeFactors !== null)
    rows.push(["Prime factors with multiplicity Ω(n)", String(d.totalPrimeFactors)]);
  if (d.liouville !== null) rows.push(["Liouville λ(n)", String(d.liouville)]);
  if (d.radical !== null) rows.push(["Radical rad(n)", d.radical.toString()]);
  if (d.aliquotSum !== null) rows.push(["Aliquot sum s(n)", d.aliquotSum.toString()]);
  if (d.abundancyIndex !== null) rows.push(["Abundancy index σ(n)/n", d.abundancyIndex]);
  if (d.englishName !== null) rows.push(["English name", d.englishName]);
  rows.push(["Base 36", d.base36]);
  rows.push(["Factorial number system", d.factorialNumberSystem]);
  if (d.factorialValue !== null) rows.push(["Factorial n!", String(d.factorialValue)]);
  if (d.triangularValue !== null) rows.push(["Triangular number T_n", String(d.triangularValue)]);
  if (d.sumOfSquaresValue !== null)
    rows.push(["Sum of squares 1^2+...+n^2", String(d.sumOfSquaresValue)]);
  if (d.primorialValue !== null) rows.push(["Primorial n#", String(d.primorialValue)]);
  rows.push([
    "Divisors",
    d.divisors === null
      ? "not listed beyond exact limit"
      : d.divisors.length === 0
        ? "infinitely many"
        : d.divisors.join(", "),
  ]);
  return {
    ok: true,
    title: `Integer ${d.canonical}`,
    interpretation: d.canonical,
    documentTitle: factorizationTitle(d),
    canonicalQueryValue: d.canonical,
    rows,
  };
}

/** e.g. "42 = 2 × 3 × 7", "97 is prime", "-12 = -(2^2 × 3)". */
function factorizationTitle(d: {
  canonical: string;
  primeFactors: readonly { prime: bigint; exponent: number }[] | null;
  isPrime: boolean | null;
}): string {
  if (d.isPrime) return `${d.canonical} is prime`;
  if (d.primeFactors === null || d.primeFactors.length === 0) return `Integer ${d.canonical}`;
  const product = d.primeFactors
    .map(({ prime, exponent }) => (exponent === 1 ? `${prime}` : `${prime}^${exponent}`))
    .join(" × ");
  return d.canonical.startsWith("-")
    ? `${d.canonical} = -(${product})`
    : `${d.canonical} = ${product}`;
}
