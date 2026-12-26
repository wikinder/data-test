import { err, ok, type Result } from "./result";

export const INTEGER_MAX_DIGITS = 1000;
/**
 * Factorization budget, in Pollard rho iterations. Trial division by the
 * primes below 1000 runs first, then deterministic Miller-Rabin decides
 * primality below 2^64, then Pollard's rho splits composites. A composite
 * whose smallest prime factor is p needs about sqrt(p) iterations, so the
 * budget reaches smallest factors around 10^14, i.e. balanced semiprimes up
 * to about 10^28. Beyond the budget the factorization is reported as not
 * computed instead of guessing. Measured timings are in the README.
 */
export const INTEGER_FACTOR_BUDGET = 5_000_000;
export const INTEGER_DIVISOR_LIMIT = 1_000_000n;
/** Neighboring-prime search examines at most this many odd candidates. */
export const INTEGER_NEIGHBOR_BUDGET = 100_000;

export type Primality = "prime" | "composite" | "probable-prime" | "neither";

export interface IntegerData {
  readonly canonical: string;
  readonly value: bigint;
  readonly sign: "negative" | "zero" | "positive";
  readonly parity: "even" | "odd";
  readonly decimalDigits: number;
  readonly binary: string;
  readonly octal: string;
  readonly hexadecimal: string;
  readonly primality: Primality | null;
  readonly isPrime: boolean | null;
  readonly previousPrime: bigint | null;
  readonly nextPrime: bigint | null;
  readonly primeFactors: readonly { readonly prime: bigint; readonly exponent: number }[] | null;
  readonly divisors: readonly bigint[] | null;
  readonly divisorCount: bigint | null;
  readonly divisorSum: bigint | null;
  readonly totient: bigint | null;
  readonly mobius: number | null;
  readonly abundance: "perfect" | "abundant" | "deficient" | null;
  readonly digitSum: number;
  readonly digitProduct: bigint;
  /** Alternating digit sum from the units digit; divisible by 11 iff n is. */
  readonly alternatingDigitSum: number;
  readonly digitalRoot: number;
  readonly isPerfectSquare: boolean;
  readonly squareRoot: bigint | null;
  readonly isTriangular: boolean;
  readonly triangularIndex: bigint | null;
  /** Named classifications the number belongs to; non-members are omitted. */
  readonly classifications: readonly string[];
  readonly amicablePartner: bigint | null;
  /** Exact pi(x) by sieve, for 0 <= x <= INTEGER_PRIME_PI_LIMIT. */
  readonly primePi: number | null;
  /** x / ln x, the prime number theorem approximation of pi(x). */
  readonly primePiApprox: number | null;
  /** x / (ln x - 1), Legendre's approximation of pi(x). */
  readonly primePiApproxLegendre: number | null;
  /** Collatz total stopping time and peak, for 1 <= x <= 10^12 (step cap). */
  readonly collatz: { readonly steps: number; readonly peak: bigint } | null;
  /** Goldbach partitions p <= q, p + q = x, for even 4 <= x <= 10^6. */
  readonly goldbach: {
    readonly count: number;
    readonly first: readonly [number, number];
    readonly last: readonly [number, number];
  } | null;
  /** Median of the divisor list when the list itself is computed. */
  readonly divisorMedian: number | null;
  /** Gaps to the neighboring primes: value - previous, next - value. */
  readonly primeGapBelow: bigint | null;
  readonly primeGapAbove: bigint | null;
  /**
   * When the value belongs to a twin prime pair (p, p + 2) with
   * p + 2 <= INTEGER_TWIN_LIMIT, the 1-based index of that pair among all
   * twin pairs ordered by p. Null otherwise.
   */
  readonly twinPrimeIndex: number | null;
  /** Bit length of the absolute value (0 for zero). */
  readonly bitLength: number;
  /** Population count of the absolute value in binary. */
  readonly popcount: number;
  /** Trailing zero bits of the absolute value; null for zero. */
  readonly trailingZeroBits: number | null;
  /** Hexadecimal digit count of the absolute value. */
  readonly hexadecimalDigits: number;
  /** Sum of hexadecimal digits of the absolute value. */
  readonly hexadecimalDigitSum: number;
  /** Roman numeral for 1..3999, else null. */
  readonly romanNumeral: string | null;
  /** Steps of repeated digit-sum until one digit remains. */
  readonly additivePersistence: number;
  /** Steps of repeated digit-product until one digit remains. */
  readonly multiplicativePersistence: number;
  /** Nearest perfect square to the absolute value, with signed difference. */
  readonly nearestSquare: {
    readonly root: bigint;
    readonly square: bigint;
    readonly difference: bigint;
  };
  /** Carmichael number: composite n with a^(n-1) = 1 mod n for all a coprime to n. */
  readonly isCarmichael: boolean;
  /** How factorization was obtained; precomputation is the main path. */
  readonly factorizationMethod: "precomputed" | "pollard-rho" | "not-computed";
  /** How primality was decided; the precomputed table is the first path. */
  readonly primalityMethod: "precomputed" | "deterministic" | "probable" | "trivial";
  /** Zeckendorf representation: sum of non-consecutive Fibonacci numbers. */
  readonly zeckendorf: { readonly summands: readonly bigint[]; readonly fibbinary: string } | null;
  /** Continued fraction of sqrt(value): [a0; period...]; null for squares / <= 0. */
  readonly sqrtContinuedFraction: {
    readonly a0: bigint;
    readonly period: readonly bigint[];
  } | null;
  /** Sum of prime factors with multiplicity (sopfr); null if not factored. */
  readonly primeFactorSum: bigint | null;
  /** Number of distinct prime factors, omega(n); null if not factored. */
  readonly distinctPrimeFactors: number | null;
  /** Number of prime factors with multiplicity, Omega(n); null if not factored. */
  readonly totalPrimeFactors: number | null;
  /** Liouville function (-1)^Omega(n); null if not factored or n = 0. */
  readonly liouville: number | null;
  /** Radical: product of distinct prime factors; null if not factored. */
  readonly radical: bigint | null;
  /** Aliquot sum s(n) = sigma(n) - n; null if not factored or n <= 0. */
  readonly aliquotSum: bigint | null;
  /** Abundancy index sigma(n)/n as a reduced fraction; null if not factored. */
  readonly abundancyIndex: string | null;
  /** English name for |n| < 10^18, e.g. "forty-two"; null beyond. */
  readonly englishName: string | null;
  /** Base 36 and factorial number system representations of |n|. */
  readonly base36: string;
  readonly factorialNumberSystem: string;
  /** n! for 0 <= n <= 100; null beyond. */
  readonly factorialValue: bigint | null;
  /** Triangular number T_n = n(n+1)/2 for n >= 0; null for n < 0. */
  readonly triangularValue: bigint | null;
  /** Sum of squares 1^2+...+n^2 for n >= 0; null for n < 0. */
  readonly sumOfSquaresValue: bigint | null;
  /** Primorial n# (product of primes <= n) for 0 <= n <= 100; null beyond. */
  readonly primorialValue: bigint | null;
}

export const INTEGER_TWIN_LIMIT = 10_000_000;

export const INTEGER_PRIME_PI_LIMIT = 10_000_000;

/**
 * Precomputation is the main path: a sieve table up to this limit decides
 * primality instantly and trial division by its primes fully factors any
 * integer up to 10^14. Beyond that, Pollard's rho takes over; still larger
 * general factorization needs ECM / number-field-sieve class methods,
 * which are not implemented in the browser and are reported as such.
 */
const INTEGER_PRECOMPUTED_LIMIT = 10_000_000;

const INTEGER_PATTERN = /^-?\d+$/;

export function parseInteger(input: string): Result<IntegerData> {
  if (!INTEGER_PATTERN.test(input)) {
    return err("Expected a decimal integer without spaces, plus sign, or exponent.");
  }
  const digits = input.startsWith("-") ? input.slice(1) : input;
  if (digits.length > INTEGER_MAX_DIGITS) {
    return err(`Expected at most ${INTEGER_MAX_DIGITS} decimal digits.`);
  }
  const value = BigInt(input);
  const absolute = value < 0n ? -value : value;
  const factorization =
    absolute < 2n ? { factors: [], method: "precomputed" as const } : factorizeWithMethod(absolute);
  const factors = factorization.factors;
  const primality = primalityOf(value, factors);
  const divisorCount = factors === null ? null : countDivisors(factors);
  const divisorSum = factors === null ? null : sumDivisors(factors);
  const triangularIndex = triangularIndexOf(absolute);
  const amicablePartner = amicablePartnerOf(value, factors);
  const previous = previousPrime(value);
  const next = nextPrime(value);
  return ok({
    canonical: value.toString(),
    value,
    sign: value < 0n ? "negative" : value > 0n ? "positive" : "zero",
    parity: value % 2n === 0n ? "even" : "odd",
    decimalDigits: absolute.toString().length,
    binary: formatSignedBase(value, 2),
    octal: formatSignedBase(value, 8),
    hexadecimal: formatSignedBase(value, 16),
    primality,
    isPrime: primality === null ? null : primality === "prime",
    previousPrime: previous,
    nextPrime: next,
    primeFactors: factors,
    divisors: absolute <= INTEGER_DIVISOR_LIMIT ? divisors(absolute) : null,
    divisorCount,
    divisorSum,
    totient: factors === null ? null : totient(absolute, factors),
    mobius: factors === null ? null : mobius(factors),
    abundance:
      divisorSum === null || value <= 0n
        ? null
        : divisorSum === 2n * value
          ? "perfect"
          : divisorSum > 2n * value
            ? "abundant"
            : "deficient",
    digitSum: digitSum(absolute),
    digitProduct: digitProduct(absolute),
    alternatingDigitSum: alternatingDigitSum(absolute),
    digitalRoot: digitalRoot(absolute),
    isPerfectSquare: integerSquareRoot(absolute) ** 2n === absolute,
    squareRoot: perfectSquareRoot(absolute),
    isTriangular: triangularIndex !== null,
    triangularIndex,
    classifications: classificationsOf(value, absolute, factors, primality, amicablePartner),
    amicablePartner,
    primePi: primePiExact(value),
    primePiApprox: primePiApproxOf(value, false),
    primePiApproxLegendre: primePiApproxOf(value, true),
    collatz: collatzOf(value),
    goldbach: goldbachOf(value),
    divisorMedian: divisorMedianOf(absolute),
    primeGapBelow: previous === null ? null : value - previous,
    primeGapAbove: next === null ? null : next - value,
    twinPrimeIndex: twinPrimeIndexOf(value),
    bitLength: absolute === 0n ? 0 : absolute.toString(2).length,
    popcount: popcountOf(absolute),
    trailingZeroBits: trailingZeroBitsOf(absolute),
    hexadecimalDigits: absolute.toString(16).length,
    hexadecimalDigitSum: [...absolute.toString(16)].reduce(
      (acc, ch) => acc + Number.parseInt(ch, 16),
      0,
    ),
    romanNumeral: romanNumeralOf(value),
    additivePersistence: persistenceOf(absolute, false),
    multiplicativePersistence: persistenceOf(absolute, true),
    nearestSquare: nearestSquareOf(absolute),
    isCarmichael: isCarmichaelNumber(value, factors),
    factorizationMethod: factors === null ? "not-computed" : factorization.method,
    primalityMethod:
      value < 2n
        ? "trivial"
        : value <= BigInt(INTEGER_PRECOMPUTED_LIMIT)
          ? "precomputed"
          : value < 1n << 64n
            ? "deterministic"
            : "probable",
    zeckendorf: value > 0n ? zeckendorfOf(value) : null,
    sqrtContinuedFraction: sqrtContinuedFractionOf(value),
    primeFactorSum:
      factors === null ? null : factors.reduce((acc, f) => acc + f.prime * BigInt(f.exponent), 0n),
    distinctPrimeFactors: factors === null ? null : factors.length,
    totalPrimeFactors: factors === null ? null : factors.reduce((acc, f) => acc + f.exponent, 0),
    liouville:
      factors === null || value === 0n
        ? null
        : factors.reduce((acc, f) => acc + f.exponent, 0) % 2 === 0
          ? 1
          : -1,
    radical: factors === null ? null : factors.reduce((acc, f) => acc * f.prime, 1n),
    aliquotSum: divisorSum === null || value <= 0n ? null : divisorSum - value,
    abundancyIndex: divisorSum === null || value <= 0n ? null : reducedFraction(divisorSum, value),
    englishName: englishNameOf(value),
    base36: absolute.toString(36).toUpperCase(),
    factorialNumberSystem: factorialNumberSystemOf(absolute),
    factorialValue: factorialValueOf(value),
    triangularValue: value < 0n ? null : (value * (value + 1n)) / 2n,
    sumOfSquaresValue: value < 0n ? null : (value * (value + 1n) * (2n * value + 1n)) / 6n,
    primorialValue: primorialValueOf(value),
  });
}

function primalityOf(
  value: bigint,
  factors: readonly { prime: bigint; exponent: number }[] | null,
): Primality | null {
  if (value < 2n) return "neither";
  if (factors !== null) {
    if (factors.length === 1 && factors[0]?.exponent === 1 && factors[0]?.prime === value)
      return value < 1n << 64n ? "prime" : "probable-prime";
    return "composite";
  }
  if (value < 1n << 64n) return isPrimeDeterministic(value) ? "prime" : "composite";
  return isProbablePrime(value) ? "probable-prime" : "composite";
}

function isPrimeForSearch(value: bigint): boolean {
  return value < 1n << 64n ? isPrimeDeterministic(value) : isProbablePrime(value);
}

/** Largest prime strictly below value, or null if none / budget exhausted. */
export function previousPrime(value: bigint): bigint | null {
  if (value <= 2n) return null;
  let candidate = value - 1n;
  if (candidate === 2n) return 2n;
  if (candidate % 2n === 0n) candidate -= 1n;
  for (let i = 0; i < INTEGER_NEIGHBOR_BUDGET && candidate >= 3n; i += 1) {
    if (isPrimeForSearch(candidate)) return candidate;
    candidate -= 2n;
  }
  return candidate === 2n ? 2n : null;
}

/** Smallest prime strictly above value, or null if the budget is exhausted. */
export function nextPrime(value: bigint): bigint | null {
  if (value < 2n) return 2n;
  let candidate = value + 1n;
  if (candidate % 2n === 0n) candidate += 1n;
  for (let i = 0; i < INTEGER_NEIGHBOR_BUDGET; i += 1) {
    if (isPrimeForSearch(candidate)) return candidate;
    candidate += 2n;
  }
  return null;
}

/** Exact pi(x) by sieve of Eratosthenes within INTEGER_PRIME_PI_LIMIT. */
export function primePiExact(value: bigint): number | null {
  if (value < 0n || value > BigInt(INTEGER_PRIME_PI_LIMIT)) return null;
  const limit = Number(value);
  if (limit < 2) return 0;
  const composite = new Uint8Array(limit + 1);
  let count = 0;
  for (let candidate = 2; candidate <= limit; candidate += 1) {
    if (composite[candidate] === 1) continue;
    count += 1;
    if (candidate * candidate <= limit) {
      for (let multiple = candidate * candidate; multiple <= limit; multiple += candidate) {
        composite[multiple] = 1;
      }
    }
  }
  return count;
}

/**
 * x / ln x (or x / (ln x - 1) for Legendre), for 2 <= x <= 10^15 where a
 * double still represents the result with useful precision.
 */
function primePiApproxOf(value: bigint, legendre: boolean): number | null {
  if (value < 2n || value > 1_000_000_000_000_000n) return null;
  const x = Number(value);
  const denominator = Math.log(x) - (legendre ? 1 : 0);
  return denominator > 0 ? x / denominator : null;
}

export const INTEGER_COLLATZ_LIMIT = 1_000_000_000_000n;
export const INTEGER_GOLDBACH_LIMIT = 1_000_000;

/** Collatz trajectory length to 1 and its peak; null outside 1..10^12. */
export function collatzOf(value: bigint): IntegerData["collatz"] {
  if (value < 1n || value > INTEGER_COLLATZ_LIMIT) return null;
  let current = value;
  let peak = value;
  let steps = 0;
  while (current !== 1n && steps < 100_000) {
    current = current % 2n === 0n ? current / 2n : 3n * current + 1n;
    if (current > peak) peak = current;
    steps += 1;
  }
  return current === 1n ? { steps, peak } : null;
}

/** Goldbach partition count by sieve; null unless even and 4..10^6. */
export function goldbachOf(value: bigint): IntegerData["goldbach"] {
  if (value < 4n || value > BigInt(INTEGER_GOLDBACH_LIMIT) || value % 2n !== 0n) return null;
  const x = Number(value);
  const composite = new Uint8Array(x + 1);
  composite[0] = composite[1] = 1;
  for (let p = 2; p * p <= x; p += 1)
    if (composite[p] === 0) for (let m = p * p; m <= x; m += p) composite[m] = 1;
  let count = 0;
  let first: readonly [number, number] | null = null;
  let last: readonly [number, number] | null = null;
  for (let p = 2; p <= x / 2; p += 1) {
    if (composite[p] === 0 && composite[x - p] === 0) {
      count += 1;
      first ??= [p, x - p];
      last = [p, x - p];
    }
  }
  return first === null || last === null ? null : { count, first, last };
}

function divisorMedianOf(absolute: bigint): number | null {
  if (absolute === 0n || absolute > INTEGER_DIVISOR_LIMIT) return null;
  const list = divisors(absolute);
  const mid = Math.floor(list.length / 2);
  return list.length % 2 === 1
    ? Number(list[mid])
    : (Number(list[mid - 1]) + Number(list[mid])) / 2;
}

function countDivisors(factors: readonly { exponent: number }[]): bigint {
  return factors.reduce((acc, { exponent }) => acc * BigInt(exponent + 1), 1n);
}

function sumDivisors(factors: readonly { prime: bigint; exponent: number }[]): bigint {
  return factors.reduce(
    (acc, { prime, exponent }) => acc * ((prime ** BigInt(exponent + 1) - 1n) / (prime - 1n)),
    1n,
  );
}

function totient(value: bigint, factors: readonly { prime: bigint; exponent: number }[]): bigint {
  let result = value;
  for (const { prime } of factors) result = (result / prime) * (prime - 1n);
  return result;
}

function mobius(factors: readonly { exponent: number }[]): number {
  if (factors.some(({ exponent }) => exponent > 1)) return 0;
  return factors.length % 2 === 0 ? 1 : -1;
}

function triangularIndexOf(value: bigint): bigint | null {
  const discriminant = 8n * value + 1n;
  const root = integerSquareRoot(discriminant);
  if (root * root !== discriminant) return null;
  const index = (root - 1n) / 2n;
  return (index * (index + 1n)) / 2n === value ? index : null;
}

function digitSum(value: bigint): number {
  let sum = 0;
  for (const digit of value.toString()) sum += digit.charCodeAt(0) - 48;
  return sum;
}

function digitProduct(value: bigint): bigint {
  let product = 1n;
  for (const digit of value.toString()) product *= BigInt(digit.charCodeAt(0) - 48);
  return product;
}

function alternatingDigitSum(value: bigint): number {
  const digits = value.toString();
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = digits.charCodeAt(digits.length - 1 - i) - 48;
    sum += i % 2 === 0 ? d : -d;
  }
  return sum;
}

function digitalRoot(value: bigint): number {
  if (value === 0n) return 0;
  const remainder = value % 9n;
  return remainder === 0n ? 9 : Number(remainder);
}

/** Exact floor of the square root, by Newton iteration on bigint. */
export function integerSquareRoot(value: bigint): bigint {
  if (value < 0n) throw new RangeError("integerSquareRoot expects a non-negative integer.");
  if (value < 2n) return value;
  let estimate = 1n << BigInt(Math.ceil(value.toString(2).length / 2));
  let next = (estimate + value / estimate) >> 1n;
  while (next < estimate) {
    estimate = next;
    next = (estimate + value / estimate) >> 1n;
  }
  return estimate;
}

function perfectSquareRoot(value: bigint): bigint | null {
  const root = integerSquareRoot(value);
  return root * root === value ? root : null;
}

function formatSignedBase(value: bigint, base: number): string {
  const absolute = value < 0n ? -value : value;
  const body = absolute.toString(base);
  return value < 0n ? `-${body}` : body;
}

interface PrecomputedPrimes {
  readonly isPrimeTable: Uint8Array;
  readonly primes: readonly number[];
}

let precomputedCache: PrecomputedPrimes | null = null;

/** Sieve table up to INTEGER_PRECOMPUTED_LIMIT, built once on first use. */
function precomputedPrimes(): PrecomputedPrimes {
  if (precomputedCache !== null) return precomputedCache;
  const limit = INTEGER_PRECOMPUTED_LIMIT;
  const isPrimeTable = new Uint8Array(limit + 1).fill(1);
  isPrimeTable[0] = 0;
  isPrimeTable[1] = 0;
  for (let i = 2; i * i <= limit; i += 1)
    if (isPrimeTable[i] === 1) for (let j = i * i; j <= limit; j += i) isPrimeTable[j] = 0;
  const primes: number[] = [];
  for (let i = 2; i <= limit; i += 1) if (isPrimeTable[i] === 1) primes.push(i);
  precomputedCache = { isPrimeTable, primes };
  return precomputedCache;
}

const SMALL_PRIMES: readonly bigint[] = [
  2n,
  3n,
  5n,
  7n,
  11n,
  13n,
  17n,
  19n,
  23n,
  29n,
  31n,
  37n,
  41n,
  43n,
  47n,
  53n,
];

/**
 * Full factorization, or null when the Pollard rho budget is exhausted.
 * A returned factorization always multiplies back to the input; each factor
 * is prime by deterministic Miller-Rabin below 2^64 and by a 16-base strong
 * probable-prime test above it.
 */
export function factorize(
  value: bigint,
  budgetIterations: number = INTEGER_FACTOR_BUDGET,
): readonly { prime: bigint; exponent: number }[] | null {
  return factorizeWithMethod(value, budgetIterations).factors;
}

function factorizeWithMethod(
  value: bigint,
  budgetIterations: number = INTEGER_FACTOR_BUDGET,
): {
  factors: readonly { prime: bigint; exponent: number }[] | null;
  method: "precomputed" | "pollard-rho";
} {
  if (value < 2n) return { factors: [], method: "precomputed" };
  // Iteration cost grows with digit length; scale the budget so very
  // large inputs still finish in seconds rather than minutes.
  const digits = value.toString().length;
  const scaled =
    digits <= 28 ? budgetIterations : Math.floor(budgetIterations * (28 / digits) ** 2);
  const budget = { remaining: Math.max(scaled, 10_000) };
  const found: bigint[] = [];
  const state = { usedPollardRho: false };
  if (!split(value, found, budget, state)) return { factors: null, method: "pollard-rho" };
  found.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const factors: { prime: bigint; exponent: number }[] = [];
  for (const prime of found) {
    const last = factors[factors.length - 1];
    if (last && last.prime === prime) last.exponent += 1;
    else factors.push({ prime, exponent: 1 });
  }
  return { factors, method: state.usedPollardRho ? "pollard-rho" : "precomputed" };
}

function split(
  value: bigint,
  found: bigint[],
  budget: { remaining: number },
  state: { usedPollardRho: boolean },
): boolean {
  let remaining = value;
  // Main path: trial division by the precomputed prime table. This fully
  // factors any remaining value up to INTEGER_PRECOMPUTED_LIMIT^2 = 10^14.
  if (remaining <= BigInt(Number.MAX_SAFE_INTEGER)) {
    // Fast number path: fully factors up to 10^14 by table trial division.
    let rest = Number(remaining);
    for (const primeNumber of precomputedPrimes().primes) {
      if (primeNumber * primeNumber > rest) break;
      while (rest % primeNumber === 0) {
        found.push(BigInt(primeNumber));
        rest /= primeNumber;
      }
      if (rest === 1) return true;
    }
    remaining = BigInt(rest);
  } else {
    // Beyond the table's full-factorization range, strip small factors
    // from the table, then hand over to Pollard's rho.
    for (const primeNumber of precomputedPrimes().primes) {
      if (primeNumber > 100_000) break;
      const prime = BigInt(primeNumber);
      while (remaining % prime === 0n) {
        found.push(prime);
        remaining /= prime;
      }
      if (remaining === 1n) return true;
    }
  }
  if (remaining === 1n) return true;
  if (isPrimeForSearch(remaining)) {
    found.push(remaining);
    return true;
  }
  state.usedPollardRho = true;
  const divisor = pollardRho(remaining, budget);
  if (divisor === null) return false;
  return split(divisor, found, budget, state) && split(remaining / divisor, found, budget, state);
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x;
}

function modPow(base: bigint, exponent: bigint, modulus: bigint): bigint {
  let result = 1n;
  let factor = base % modulus;
  let power = exponent;
  while (power > 0n) {
    if (power & 1n) result = (result * factor) % modulus;
    factor = (factor * factor) % modulus;
    power >>= 1n;
  }
  return result;
}

/**
 * Deterministic Miller-Rabin for n < 2^64 using the known 7-base set
 * {2, 325, 9375, 28178, 450775, 9780504, 1795265022}. Above 2^64 it only
 * proves compositeness by small factors and otherwise returns false;
 * callers use isProbablePrime there.
 */
export function isPrimeDeterministic(value: bigint): boolean {
  if (value < 2n) return false;
  if (value <= BigInt(INTEGER_PRECOMPUTED_LIMIT))
    return precomputedPrimes().isPrimeTable[Number(value)] === 1;
  for (const prime of SMALL_PRIMES) {
    if (value === prime) return true;
    if (value % prime === 0n) return false;
    if (prime * prime > value) return true;
  }
  if (value >= 1n << 64n) return false;
  return millerRabin(value, [2n, 325n, 9375n, 28178n, 450775n, 9780504n, 1795265022n]);
}

/** Strong probable-prime test with the first 16 prime bases (any size). */
export function isProbablePrime(value: bigint): boolean {
  if (value < 2n) return false;
  for (const prime of SMALL_PRIMES.slice(0, 16)) {
    if (value === prime) return true;
    if (value % prime === 0n) return false;
  }
  return millerRabin(value, SMALL_PRIMES.slice(0, 16));
}

function millerRabin(value: bigint, bases: readonly bigint[]): boolean {
  let d = value - 1n;
  let r = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    r += 1;
  }
  for (const base of bases) {
    const a = base % value;
    if (a === 0n) continue;
    let x = modPow(a, d, value);
    if (x === 1n || x === value - 1n) continue;
    let composite = true;
    for (let i = 1; i < r; i += 1) {
      x = (x * x) % value;
      if (x === value - 1n) {
        composite = false;
        break;
      }
    }
    if (composite) return false;
  }
  return true;
}

/** Pollard's rho with Brent cycle detection and batched gcd. */
function pollardRho(value: bigint, budget: { remaining: number }): bigint | null {
  if (value % 2n === 0n) return 2n;
  for (let attempt = 1n; ; attempt += 1n) {
    const c = attempt;
    let y = 2n + attempt;
    let r = 1;
    let q = 1n;
    let g = 1n;
    let x = 0n;
    let ys = 0n;
    const step = (v: bigint): bigint => (v * v + c) % value;
    while (g === 1n) {
      x = y;
      for (let i = 0; i < r; i += 1) y = step(y);
      let k = 0;
      while (k < r && g === 1n) {
        ys = y;
        const batch = Math.min(128, r - k);
        for (let i = 0; i < batch; i += 1) {
          y = step(y);
          const diff = x > y ? x - y : y - x;
          if (diff !== 0n) q = (q * diff) % value;
        }
        g = gcd(q, value);
        k += batch;
        budget.remaining -= batch;
        if (budget.remaining <= 0) return null;
      }
      r *= 2;
    }
    if (g === value) {
      do {
        ys = step(ys);
        const diff = x > ys ? x - ys : ys - x;
        g = gcd(diff, value);
        budget.remaining -= 1;
        if (budget.remaining <= 0) return null;
      } while (g === 1n);
    }
    if (g !== value) return g;
  }
}

function divisors(value: bigint): readonly bigint[] {
  if (value === 0n) return [];
  const lower: bigint[] = [];
  const upper: bigint[] = [];
  for (let candidate = 1n; candidate * candidate <= value; candidate += 1n) {
    if (value % candidate !== 0n) continue;
    lower.push(candidate);
    const pair = value / candidate;
    if (pair !== candidate) upper.push(pair);
  }
  return [...lower, ...upper.toReversed()];
}

/**
 * Named classifications of an integer, shown only when the number belongs
 * to the class. Definitions (all exact, bigint):
 * prime / probable prime / composite / semiprime (product of two primes) /
 * squarefree (no squared prime factor) / prime power (p^k, k>=2) /
 * perfect, abundant, deficient (sigma(n) vs 2n) / amicable (partner shown) /
 * perfect square / perfect cube / triangular / pentagonal / hexagonal /
 * tetrahedral / square pyramidal / pronic (k(k+1)) / Fibonacci / Lucas /
 * Catalan / Mersenne number (2^k-1) / Mersenne prime / Fermat number
 * (2^(2^k)+1) / factorial / primorial / power of two / palindrome /
 * Harshad (divisible by digit sum) / narcissistic (sum of digits^digits) /
 * happy (iterated digit squares reach 1) / Kaprekar / Smith (digit sum
 * equals sum of prime factor digits) / evil / odious (binary popcount
 * parity) / pernicious (popcount prime) / twin prime / cousin prime /
 * sexy prime / Sophie Germain prime (2p+1 prime) / safe prime ((p-1)/2
 * prime) / polite (sum of consecutive positive integers, not a power of 2).
 */
function classificationsOf(
  value: bigint,
  absolute: bigint,
  factors: readonly { prime: bigint; exponent: number }[] | null,
  primality: Primality | null,
  amicablePartner: bigint | null,
): readonly string[] {
  const names: string[] = [];
  if (value === 0n) names.push("zero");
  if (primality === "prime") names.push("prime");
  if (primality === "probable-prime") names.push("probable prime");
  if (primality === "composite") names.push("composite");
  if (factors !== null && value > 1n) {
    const total = factors.reduce((acc, f) => acc + f.exponent, 0);
    if (total === 2) names.push("semiprime");
    if (factors.every((f) => f.exponent === 1)) names.push("squarefree");
    if (factors.length === 1 && (factors[0]?.exponent ?? 0) >= 2) names.push("prime power");
    const sigma = sumDivisors(factors);
    if (sigma === 2n * value) names.push("perfect");
    if (sigma % value === 0n && sigma / value >= 3n)
      names.push(`multiply perfect (k=${sigma / value})`);
    if (isSuperperfect(value, sigma)) names.push("superperfect");
    const largestPrimeFactor = factors[factors.length - 1]?.prime ?? 0n;
    if (largestPrimeFactor <= 5n) names.push("regular (5-smooth)");
    else if (largestPrimeFactor <= 7n) names.push("humble (7-smooth)");
    if (sigma > 2n * value) names.push("abundant");
    else if (sigma < 2n * value) names.push("deficient");
    if (amicablePartner !== null) names.push(`amicable (with ${amicablePartner})`);
    if (isSmith(value, factors)) names.push("Smith");
    if (factors.length === 3 && factors.every((f) => f.exponent === 1)) names.push("sphenic");
    if (factors.every((f) => f.exponent >= 2)) names.push("powerful");
    if (isPractical(value, factors)) names.push("practical");
    if (isWeird(value, factors)) names.push("weird");
    if (isSemiperfect(value, sigma)) names.push("semiperfect");
    if (value % countDivisors(factors) === 0n) names.push("refactorable");
  }
  if (primality === "prime" || primality === "probable-prime") {
    if (isPrimeForSearch(value - 2n) || isPrimeForSearch(value + 2n)) names.push("twin prime");
    if (isPrimeForSearch(value - 4n) || isPrimeForSearch(value + 4n)) names.push("cousin prime");
    if (isPrimeForSearch(value - 6n) || isPrimeForSearch(value + 6n)) names.push("sexy prime");
    if (isPrimeForSearch(2n * value + 1n)) names.push("Sophie Germain prime");
    if (value > 2n && isPrimeForSearch((value - 1n) / 2n)) names.push("safe prime");
    if (isChenPrime(value)) names.push("Chen prime");
    if (isWilsonPrime(value)) names.push("Wilson prime");
    if (isWieferichPrime(value)) names.push("Wieferich prime");
    if (isWagstaffPrime(value)) names.push("Wagstaff prime");
  }
  if (perfectSquareRoot(absolute) !== null) names.push("perfect square");
  if (integerCubeRoot(absolute) ** 3n === absolute) names.push("perfect cube");
  if (triangularIndexOf(absolute) !== null) names.push("triangular");
  if (isPolygonal(absolute, 5)) names.push("pentagonal");
  if (isPolygonal(absolute, 6)) names.push("hexagonal");
  if (isTetrahedral(absolute)) names.push("tetrahedral");
  if (isSquarePyramidal(absolute)) names.push("square pyramidal");
  if (isPronic(absolute)) names.push("pronic");
  if (isFibonacci(absolute)) names.push("Fibonacci");
  if (isLucas(absolute)) names.push("Lucas");
  if (isCatalan(absolute)) names.push("Catalan");
  if (value > 0n && (value & (value + 1n)) === 0n) {
    names.push("Mersenne number");
    if (primality === "prime" || primality === "probable-prime") names.push("Mersenne prime");
  }
  if (isFermatNumber(value)) names.push("Fermat number");
  if (value > 0n && (value & (value - 1n)) === 0n) names.push("power of two");
  if (value > 1n && isFactorial(value)) names.push("factorial");
  if (value > 1n && isPrimorial(value)) names.push("primorial");
  const text = absolute.toString();
  if (text.length > 1 && text === [...text].toReversed().join("")) names.push("palindrome");
  if (value > 0n && digitSum(absolute) > 0 && value % BigInt(digitSum(absolute)) === 0n)
    names.push("Harshad");
  if (isNarcissistic(absolute)) names.push("narcissistic");
  if (value > 0n && isHappy(value)) names.push("happy");
  if (isCarmichaelNumber(value, factors)) names.push("Carmichael");
  if (isKaprekar(absolute)) names.push("Kaprekar");
  if (isBell(absolute)) names.push("Bell");
  if (isMotzkin(absolute)) names.push("Motzkin");
  if (isEuclidNumber(value)) names.push("Euclid number");
  if (isLeyland(absolute)) names.push("Leyland");
  if (isVampire(absolute)) names.push("vampire");
  if (isAutomorphic(absolute)) names.push("automorphic");
  if (isDudeney(absolute)) names.push("Dudeney");
  if (value > 0n && isMoran(value)) names.push("Moran");
  if (factors !== null && value > 1n) {
    const kind = digitEconomy(value, factors);
    if (kind !== null) names.push(kind);
  }
  if (primality === "prime" || primality === "probable-prime") {
    if (text.length > 1 && text === [...text].toReversed().join(""))
      names.push("palindromic prime");
    const reversed = BigInt([...text].toReversed().join(""));
    if (reversed !== value && isPrimeForSearch(reversed)) names.push("emirp");
    if (isCircularPrime(text)) names.push("circular prime");
  }
  if (value > 0n) {
    const popcount = [...value.toString(2)].filter((bit) => bit === "1").length;
    names.push(popcount % 2 === 0 ? "evil" : "odious");
    if (isPrimeForSearch(BigInt(popcount))) names.push("pernicious");
    if ((value & (value - 1n)) !== 0n) names.push("polite");
  }
  return names;
}

function isSmith(value: bigint, factors: readonly { prime: bigint; exponent: number }[]): boolean {
  if (factors.length === 1 && factors[0]?.exponent === 1) return false;
  const factorDigitSum = factors.reduce((acc, f) => acc + digitSum(f.prime) * f.exponent, 0);
  return digitSum(value) === factorDigitSum;
}

function isLucas(value: bigint): boolean {
  // n is a Lucas number iff 5n^2+20 or 5n^2-20 is a perfect square (n != 1 handled by both).
  const a = 5n * value * value + 20n;
  const b = 5n * value * value - 20n;
  return perfectSquareRoot(a) !== null || (b >= 0n && perfectSquareRoot(b) !== null);
}

function isCatalan(value: bigint): boolean {
  if (value === 0n) return false;
  let catalan = 1n;
  for (let n = 0n; catalan <= value; n += 1n) {
    if (catalan === value) return true;
    catalan = (catalan * 2n * (2n * n + 1n)) / (n + 2n);
  }
  return false;
}

function isFermatNumber(value: bigint): boolean {
  if (value < 3n) return false;
  const shifted = value - 1n;
  if ((shifted & (shifted - 1n)) !== 0n) return false;
  const exponent = BigInt(shifted.toString(2).length - 1);
  return (exponent & (exponent - 1n)) === 0n;
}

function isPrimorial(value: bigint): boolean {
  let product = 1n;
  for (const prime of SMALL_PRIMES) {
    product *= prime;
    if (product === value) return true;
    if (product > value) return false;
  }
  let candidate = 1009n;
  while (product <= value) {
    if (isPrimeDeterministic(candidate)) {
      product *= candidate;
      if (product === value) return true;
    }
    candidate += 2n;
  }
  return false;
}

function isNarcissistic(value: bigint): boolean {
  const digits = value.toString();
  const power = BigInt(digits.length);
  let sum = 0n;
  for (const digit of digits) sum += BigInt(digit) ** power;
  return sum === value;
}

function isHappy(value: bigint): boolean {
  let current = value;
  const seen = new Set<bigint>();
  while (current !== 1n && !seen.has(current)) {
    seen.add(current);
    let sum = 0n;
    for (const digit of current.toString()) sum += BigInt(digit) ** 2n;
    current = sum;
  }
  return current === 1n;
}

function isKaprekar(value: bigint): boolean {
  if (value < 1n) return false;
  const square = (value * value).toString();
  for (let cut = 1; cut < square.length; cut += 1) {
    const left = BigInt(square.slice(0, cut));
    const right = BigInt(square.slice(cut));
    if (right > 0n && left + right === value) return true;
  }
  return value === 1n;
}

function isPronic(value: bigint): boolean {
  const root = integerSquareRoot(value);
  return root * (root + 1n) === value;
}

function isTetrahedral(value: bigint): boolean {
  // n(n+1)(n+2)/6 = value; binary search n.
  let lo = 0n;
  let hi = 1n;
  while ((hi * (hi + 1n) * (hi + 2n)) / 6n < value) hi *= 2n;
  while (lo <= hi) {
    const mid = (lo + hi) / 2n;
    const current = (mid * (mid + 1n) * (mid + 2n)) / 6n;
    if (current === value) return true;
    if (current < value) lo = mid + 1n;
    else hi = mid - 1n;
  }
  return false;
}

function isSquarePyramidal(value: bigint): boolean {
  // n(n+1)(2n+1)/6 = value; binary search n.
  let lo = 0n;
  let hi = 1n;
  while ((hi * (hi + 1n) * (2n * hi + 1n)) / 6n < value) hi *= 2n;
  while (lo <= hi) {
    const mid = (lo + hi) / 2n;
    const current = (mid * (mid + 1n) * (2n * mid + 1n)) / 6n;
    if (current === value) return true;
    if (current < value) lo = mid + 1n;
    else hi = mid - 1n;
  }
  return false;
}

export function integerCubeRoot(value: bigint): bigint {
  if (value < 0n) throw new RangeError("integerCubeRoot expects a non-negative integer.");
  if (value < 2n) return value;
  let estimate = 1n << BigInt(Math.ceil(value.toString(2).length / 3));
  let next = (2n * estimate + value / (estimate * estimate)) / 3n;
  while (next < estimate) {
    estimate = next;
    next = (2n * estimate + value / (estimate * estimate)) / 3n;
  }
  while ((estimate + 1n) ** 3n <= value) estimate += 1n;
  while (estimate ** 3n > value) estimate -= 1n;
  return estimate;
}

function isFibonacci(value: bigint): boolean {
  const a = 5n * value * value + 4n;
  const b = 5n * value * value - 4n;
  return perfectSquareRoot(a) !== null || (b >= 0n && perfectSquareRoot(b) !== null);
}

function isPolygonal(value: bigint, sides: number): boolean {
  if (value === 0n) return true;
  const s = BigInt(sides);
  const discriminant = (s - 4n) ** 2n + 8n * (s - 2n) * value;
  const root = integerSquareRoot(discriminant);
  if (root * root !== discriminant) return false;
  const numerator = root + (s - 4n);
  const denominator = 2n * (s - 2n);
  if (numerator % denominator !== 0n) return false;
  const index = numerator / denominator;
  return ((s - 2n) * index * index - (s - 4n) * index) / 2n === value;
}

function isFactorial(value: bigint): boolean {
  let remaining = value;
  for (let divisor = 2n; remaining > 1n; divisor += 1n) {
    if (remaining % divisor !== 0n) return false;
    remaining /= divisor;
  }
  return value > 1n;
}

/** The amicable partner of value, or null when value is not amicable. */
export function amicablePartnerOf(
  value: bigint,
  factors: readonly { prime: bigint; exponent: number }[] | null,
): bigint | null {
  if (value <= 0n || factors === null) return null;
  const partner = sumDivisors(factors) - value;
  if (partner <= 0n || partner === value) return null;
  // The partner is an auxiliary check; cap its factorization budget so a
  // hard partner cannot dominate the whole page computation.
  const partnerFactors = factorize(partner, 500_000);
  if (partnerFactors === null) return null;
  return sumDivisors(partnerFactors) - partner === value ? partner : null;
}

function popcountOf(absolute: bigint): number {
  let count = 0;
  let rest = absolute;
  while (rest > 0n) {
    count += Number(rest & 1n);
    rest >>= 1n;
  }
  return count;
}

function trailingZeroBitsOf(absolute: bigint): number | null {
  if (absolute === 0n) return null;
  let count = 0;
  let rest = absolute;
  while ((rest & 1n) === 0n) {
    count += 1;
    rest >>= 1n;
  }
  return count;
}

/**
 * 1-based index of the twin prime pair containing value, counting pairs
 * (p, p + 2) by sieve up to INTEGER_TWIN_LIMIT. Both members of a pair
 * share the same index.
 */
export function twinPrimeIndexOf(value: bigint): number | null {
  if (value < 3n || value > BigInt(INTEGER_TWIN_LIMIT)) return null;
  const x = Number(value);
  const limit = Math.min(x + 2, INTEGER_TWIN_LIMIT);
  const composite = new Uint8Array(limit + 1);
  composite[0] = composite[1] = 1;
  for (let p = 2; p * p <= limit; p += 1)
    if (composite[p] === 0) for (let m = p * p; m <= limit; m += p) composite[m] = 1;
  const isPrime = (n: number) => n >= 2 && n <= limit && composite[n] === 0;
  if (!isPrime(x) || !(isPrime(x - 2) || isPrime(x + 2))) return null;
  const lower = isPrime(x - 2) ? x - 2 : x;
  let index = 0;
  for (let p = 3; p <= lower; p += 2) if (isPrime(p) && isPrime(p + 2)) index += 1;
  return index;
}

const ROMAN_TABLE: readonly (readonly [number, string])[] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

export function romanNumeralOf(value: bigint): string | null {
  if (value < 1n || value > 3999n) return null;
  let rest = Number(value);
  let out = "";
  for (const [amount, glyph] of ROMAN_TABLE) {
    while (rest >= amount) {
      out += glyph;
      rest -= amount;
    }
  }
  return out;
}

export function persistenceOf(absolute: bigint, multiplicative: boolean): number {
  // Bigint throughout: a Number digit product overflows to exponent
  // notation for large inputs and would loop forever.
  let current = absolute;
  let steps = 0;
  while (current >= 10n) {
    let next = multiplicative ? 1n : 0n;
    for (const digit of current.toString()) {
      const d = BigInt(digit.charCodeAt(0) - 48);
      next = multiplicative ? next * d : next + d;
    }
    current = next;
    steps += 1;
  }
  return steps;
}

export function nearestSquareOf(absolute: bigint): IntegerData["nearestSquare"] {
  const root = integerSquareRoot(absolute);
  const lower = root * root;
  const upperRoot = root + 1n;
  const upper = upperRoot * upperRoot;
  return absolute - lower <= upper - absolute
    ? { root, square: lower, difference: absolute - lower }
    : { root: upperRoot, square: upper, difference: absolute - upper };
}

/** Korselt's criterion: squarefree, and p - 1 divides n - 1 for each prime p | n. */
function isCarmichaelNumber(
  value: bigint,
  factors: readonly { prime: bigint; exponent: number }[] | null,
): boolean {
  if (value < 2n || factors === null || factors.length < 3) return false;
  if (factors.some((f) => f.exponent !== 1)) return false;
  return factors.every((f) => (value - 1n) % (f.prime - 1n) === 0n);
}

/** Zeckendorf representation using Fibonacci numbers F2=1, F3=2, F4=3, ... */
export function zeckendorfOf(value: bigint): IntegerData["zeckendorf"] {
  if (value <= 0n) return null;
  const fibs: bigint[] = [1n, 2n];
  while ((fibs[fibs.length - 1] as bigint) <= value) {
    fibs.push((fibs[fibs.length - 1] as bigint) + (fibs[fibs.length - 2] as bigint));
  }
  fibs.pop();
  let rest = value;
  const summands: bigint[] = [];
  let fibbinary = "";
  for (let i = fibs.length - 1; i >= 0; i -= 1) {
    const f = fibs[i] as bigint;
    if (f <= rest) {
      summands.push(f);
      rest -= f;
      fibbinary += "1";
    } else {
      fibbinary += "0";
    }
  }
  return { summands, fibbinary };
}

/** Periodic continued fraction of sqrt(value) for non-square value > 0. */
export function sqrtContinuedFractionOf(value: bigint): IntegerData["sqrtContinuedFraction"] {
  if (value <= 0n) return null;
  const a0 = integerSquareRoot(value);
  if (a0 * a0 === value) return null;
  const period: bigint[] = [];
  let m = 0n;
  let d = 1n;
  let a = a0;
  do {
    m = d * a - m;
    d = (value - m * m) / d;
    a = (a0 + m) / d;
    period.push(a);
    if (period.length > 100_000) return null;
  } while (a !== 2n * a0);
  return { a0, period };
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function reducedFraction(numerator: bigint, denominator: bigint): string {
  const g = gcdBig(numerator, denominator);
  const n = numerator / g;
  const d = denominator / g;
  return d === 1n ? `${n}` : `${n}/${d}`;
}

const ENGLISH_ONES = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
] as const;
const ENGLISH_TENS = [
  "",
  "",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "sixty",
  "seventy",
  "eighty",
  "ninety",
] as const;
const ENGLISH_SCALES = ["", "thousand", "million", "billion", "trillion", "quadrillion"] as const;

function englishBelowThousand(n: number): string {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${ENGLISH_ONES[Math.floor(n / 100)]} hundred`);
  const rest = n % 100;
  if (rest >= 20) {
    const tens = ENGLISH_TENS[Math.floor(rest / 10)]!;
    parts.push(rest % 10 === 0 ? tens : `${tens}-${ENGLISH_ONES[rest % 10]}`);
  } else if (rest > 0) {
    parts.push(ENGLISH_ONES[rest]!);
  }
  return parts.join(" ");
}

/** English name (short scale, no "and") for |value| < 10^18. */
export function englishNameOf(value: bigint): string | null {
  const absolute = value < 0n ? -value : value;
  if (absolute >= 10n ** 18n) return null;
  if (absolute === 0n) return "zero";
  const groups: string[] = [];
  let rest = absolute;
  let scale = 0;
  while (rest > 0n) {
    const group = Number(rest % 1000n);
    if (group > 0) {
      const name = englishBelowThousand(group);
      groups.unshift(scale === 0 ? name : `${name} ${ENGLISH_SCALES[scale]}`);
    }
    rest /= 1000n;
    scale += 1;
  }
  const joined = groups.join(" ");
  return value < 0n ? `negative ${joined}` : joined;
}

/** Factorial number system digits (most significant first), e.g. 463 = 341010. */
export function factorialNumberSystemOf(absolute: bigint): string {
  if (absolute === 0n) return "0";
  const digits: bigint[] = [];
  let rest = absolute;
  let radix = 1n;
  while (rest > 0n) {
    radix += 1n;
    digits.push(rest % radix);
    rest /= radix;
  }
  // Include the 0! place (always 0), as in 463 = 341010 in factorial base.
  const ordered = [...digits.toReversed(), 0n];
  return ordered.some((d) => d > 9n) ? ordered.join(",") : ordered.join("");
}

function isChenPrime(value: bigint): boolean {
  const candidate = value + 2n;
  if (isPrimeForSearch(candidate)) return true;
  const factors = factorize(candidate);
  return factors !== null && factors.reduce((acc, f) => acc + f.exponent, 0) === 2;
}

function isWieferichPrime(value: bigint): boolean {
  if (value < 3n || value > 10_000_000n) return false;
  return modPow(2n, value - 1n, value * value) === 1n;
}

function isWilsonPrime(value: bigint): boolean {
  if (value < 2n || value > 100_000n) return false;
  const modulus = value * value;
  let factorial = 1n;
  for (let i = 2n; i < value; i += 1n) factorial = (factorial * i) % modulus;
  return (factorial + 1n) % modulus === 0n;
}

function isWagstaffPrime(value: bigint): boolean {
  // (2^p + 1) / 3 prime, p an odd prime.
  const triple = 3n * value - 1n;
  if (triple <= 0n || (triple & (triple - 1n)) !== 0n) return false;
  const exponent = BigInt(triple.toString(2).length - 1);
  return isPrimeForSearch(exponent);
}

function isPractical(
  value: bigint,
  factors: readonly { prime: bigint; exponent: number }[],
): boolean {
  if (value === 1n) return true;
  // Stewart/Sierpinski criterion on prime factorization p1^a1 < p2^a2 < ...
  let sigma = 1n;
  for (const { prime, exponent } of factors) {
    if (prime > sigma + 1n) return false;
    let term = 1n;
    let power = 1n;
    for (let i = 0; i < exponent; i += 1) {
      power *= prime;
      term += power;
    }
    sigma *= term;
  }
  return true;
}

function isWeird(value: bigint, factors: readonly { prime: bigint; exponent: number }[]): boolean {
  const sigma = sumDivisors(factors);
  if (sigma <= 2n * value) return false;
  if (value > 1_000_000n) return false;
  const proper = divisors(value).filter((d) => d < value);
  const reachable = new Uint8Array(Number(value) + 1);
  reachable[0] = 1;
  for (const d of proper) {
    const step = Number(d);
    for (let sum = Number(value) - step; sum >= 0; sum -= 1)
      if (reachable[sum] === 1) reachable[sum + step] = 1;
  }
  return reachable[Number(value)] === 0;
}

function isBell(value: bigint): boolean {
  if (value === 0n) return false;
  let row: bigint[] = [1n];
  for (let n = 0; n < 200; n += 1) {
    if (row[0] === value) return true;
    if ((row[0] ?? 0n) > value) return false;
    const next: bigint[] = [row[row.length - 1]!];
    for (let i = 0; i < row.length; i += 1) next.push(next[i]! + row[i]!);
    row = next;
  }
  return false;
}

function isMotzkin(value: bigint): boolean {
  if (value === 0n) return false;
  let previous = 1n;
  let current = 1n;
  for (let n = 1n; current <= value; n += 1n) {
    if (current === value) return true;
    const next = ((2n * n + 3n) * current + 3n * n * previous) / (n + 3n);
    previous = current;
    current = next;
  }
  return false;
}

function isEuclidNumber(value: bigint): boolean {
  return value > 2n && isPrimorial(value - 1n);
}

function isLeyland(value: bigint): boolean {
  if (value < 17n) return false;
  // x^y + y^x with y >= 2 gives 2^x < value, so x is at most log2(value).
  for (let x = 2n; 2n ** x < value; x += 1n) {
    for (let y = 2n; y <= x; y += 1n) {
      const sum = x ** y + y ** x;
      if (sum === value) return true;
      if (sum > value) break;
    }
  }
  return false;
}

function isVampire(value: bigint): boolean {
  const text = value.toString();
  // Fang search is exponential in digits; bound it to 10 digits.
  if (text.length % 2 !== 0 || text.length < 4 || text.length > 10) return false;
  const half = text.length / 2;
  const sorted = [...text].toSorted().join("");
  const low = 10n ** BigInt(half - 1);
  const high = 10n ** BigInt(half);
  for (let fang = low; fang < high && fang * fang <= value; fang += 1n) {
    if (value % fang !== 0n) continue;
    const other = value / fang;
    if (other < low || other >= high) continue;
    if (fang % 10n === 0n && other % 10n === 0n) continue;
    if ([...`${fang}${other}`].toSorted().join("") === sorted) return true;
  }
  return false;
}

function isAutomorphic(value: bigint): boolean {
  if (value === 0n) return false;
  const digits = value.toString().length;
  return (value * value) % 10n ** BigInt(digits) === value;
}

/** Cube whose digit sum is its cube root (512 = 8^3, 5+1+2 = 8). */
function isDudeney(value: bigint): boolean {
  if (value <= 1n) return false;
  const root = integerCubeRoot(value);
  return root ** 3n === value && BigInt(digitSum(value)) === root;
}

/** Harshad number whose quotient n / digitSum(n) is prime. */
function isMoran(value: bigint): boolean {
  const sum = BigInt(digitSum(value));
  return sum > 0n && value % sum === 0n && isPrimeForSearch(value / sum);
}

/**
 * Economical/frugal/extravagant: compare the digit count of n with the
 * digit count of its prime factorization (exponents > 1 written out).
 */
function digitEconomy(
  value: bigint,
  factors: readonly { prime: bigint; exponent: number }[],
): string | null {
  let factorizationDigits = 0;
  for (const f of factors) {
    factorizationDigits += f.prime.toString().length;
    if (f.exponent > 1) factorizationDigits += String(f.exponent).length;
  }
  const digits = value.toString().length;
  if (factorizationDigits < digits) return "frugal";
  if (factorizationDigits === digits) return "economical";
  return "extravagant";
}

/** Every rotation of the decimal digits is prime. */
function isCircularPrime(text: string): boolean {
  if (text.length < 2 || text.length > 19) return false;
  for (let i = 1; i < text.length; i++) {
    const rotated = text.slice(i) + text.slice(0, i);
    if (!isPrimeForSearch(BigInt(rotated))) return false;
  }
  return true;
}

function factorialValueOf(value: bigint): bigint | null {
  if (value < 0n || value > 100n) return null;
  let result = 1n;
  for (let i = 2n; i <= value; i += 1n) result *= i;
  return result;
}

/** sigma(sigma(n)) = 2n, with a capped factorization budget for sigma(n). */
function isSuperperfect(value: bigint, sigma: bigint): boolean {
  const sigmaFactors = factorize(sigma, 100_000);
  return sigmaFactors !== null && sumDivisors(sigmaFactors) === 2n * value;
}

function primorialValueOf(value: bigint): bigint | null {
  if (value < 0n || value > 100n) return null;
  let result = 1n;
  for (const prime of SMALL_PRIMES) {
    if (prime > value) break;
    result *= prime;
  }
  return result;
}

/** Abundant and a subset of proper divisors sums to n (n <= 10^6). */
function isSemiperfect(value: bigint, sigma: bigint): boolean {
  if (sigma <= 2n * value || value > 1_000_000n) return false;
  const proper = divisors(value).filter((d) => d < value);
  const reachable = new Uint8Array(Number(value) + 1);
  reachable[0] = 1;
  for (const d of proper) {
    const step = Number(d);
    for (let sum = Number(value) - step; sum >= 0; sum -= 1)
      if (reachable[sum] === 1) reachable[sum + step] = 1;
  }
  return reachable[Number(value)] === 1;
}
