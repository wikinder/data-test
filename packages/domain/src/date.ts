import { err, ok, type Result } from "./result";

export interface DateData {
  readonly canonical: string;
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly weekday: string;
  readonly weekdayIndex: number;
  readonly isLeapYear: boolean;
  readonly isLeapDay: boolean;
  readonly dayOfYear: number;
  readonly daysInMonth: number;
  readonly daysInYear: number;
  readonly epochDays: number;
  readonly julianDayNumber: number;
  readonly isoWeekYear: number;
  readonly isoWeek: number;
  readonly isoWeekday: number;
  readonly quarter: number;
  readonly daysRemainingInYear: number;
  readonly daysRemainingInMonth: number;
  readonly modifiedJulianDay: number;
  readonly rataDie: number;
  readonly ordinalDate: string;
  readonly previousDay: string;
  readonly nextDay: string;
  readonly monthName: string;
  readonly daysSinceYearStart: number;
  readonly isWeekend: boolean;
  readonly weekOfMonth: number;
  readonly isoWeeksInYear: number;
  readonly century: number;
  /**
   * Japanese national holiday name under the current rules, computed for
   * 2022-2099 (fixed dates, Happy Mondays, equinox formula, substitute
   * holidays, and citizens' holidays). Null outside that range or when
   * the date is not a holiday.
   */
  readonly japaneseHoliday: string | null;
  /** Sexagenary cycle (干支) of the year, e.g. 丙午; year starts Jan 1 here. */
  readonly sexagenaryYear: string;
  /** Sexagenary cycle of the day (1984-02-02 is 甲子 by the common reckoning
   * anchored at rata die: day 1 of 0001-01-01 proleptic Gregorian = 甲子 is
   * not assumed; anchored so 2000-01-01 = 戊午). */
  readonly sexagenaryDay: string;
  /** Nearest 二十四節気 on or before, and the next one, with dates. */
  readonly solarTerm: {
    readonly current: string;
    readonly currentDate: string;
    readonly next: string;
    readonly nextDate: string;
    readonly daysSinceCurrent: number;
  } | null;
  /** Chinese lunar calendar date via Intl (旧暦), e.g. "Eleventh Month 18". */
  readonly lunarDate: string | null;
  /** Japanese era year via Intl, e.g. 令和8年. */
  readonly japaneseEra: string | null;
  /** Julian date at 00:00 UTC on this date (JDN - 0.5). */
  readonly julianDateMidnight: number;
  /** Julian date at 12:00 UTC on this date (the JDN itself). */
  readonly julianDateNoon: number;
  /** ISO week date string, e.g. 2026-W52-6. */
  readonly isoWeekDate: string;
  /** Days since 2000-01-01 (negative before). */
  readonly daysSince2000: number;
  /** Days since 0001-01-01 proleptic Gregorian, zero-based. */
  readonly daysSinceYearOne: number;
  /** Western (Gregorian computus) Easter Sunday of this year, YYYY-MM-DD. */
  readonly easterSunday: string;
  /** Orthodox Easter of this year expressed as a Gregorian date. */
  readonly orthodoxEaster: string;
  /** e.g. "4th Saturday of December"; also whether it is the last such weekday. */
  readonly nthWeekdayOfMonth: string;
  readonly isLastWeekdayOfMonth: boolean;
  /** Unix timestamp at 00:00 UTC on this date, seconds. */
  readonly unixTimestampMidnightUtc: number;
  /** Excel 1900-system serial (with the fictitious 1900-02-29); null before 1900. */
  readonly excelSerial: number | null;
  /** GPS week number and day of week (0 = Sunday); epoch 1980-01-06. */
  readonly gpsWeek: number;
  readonly gpsDayOfWeek: number;
  /** The same day expressed in the Julian calendar, YYYY-MM-DD. */
  readonly julianCalendarDate: string;
  /** Gregorian minus Julian calendar reading, in days, on this date. */
  readonly gregorianJulianDifference: number;
  /** Chinese zodiac animal of the sexagenary year (Jan 1 year boundary here). */
  readonly zodiacAnimal: string;
  /** Tropical zodiac sign by month/day (conventional date ranges). */
  readonly zodiacSign: string;
  /** Meteorological season, northern hemisphere. */
  readonly season: string;
  readonly isFriday13th: boolean;
  /** Next Friday the 13th strictly after this date, and days until it. */
  readonly nextFriday13th: string;
  readonly daysUntilNextFriday13th: number;
  /**
   * Approximate moon age in days and illuminated fraction, from the mean
   * synodic month anchored at the 2000-01-06 new moon. Approximation only.
   */
  readonly moonAgeApprox: number;
  readonly moonIlluminationApprox: number;
  /** The date in other calendars via Intl; null out of Intl range. */
  readonly otherCalendars: {
    readonly islamic: string | null;
    readonly hebrew: string | null;
    readonly persian: string | null;
    readonly buddhist: string | null;
    readonly indian: string | null;
    readonly coptic: string | null;
    readonly ethiopic: string | null;
  };
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  return MONTH_DAYS[month - 1] ?? 0;
}

/** Howard Hinnant's days_from_civil algorithm; epoch is 1970-01-01. */
export function daysFromCivil(year: number, month: number, day: number): number {
  const adjustedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(adjustedYear / 400);
  const yearOfEra = adjustedYear - era * 400;
  const monthPrime = month > 2 ? month - 3 : month + 9;
  const dayOfYear = Math.floor((153 * monthPrime + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

/** Inverse of daysFromCivil. */
export function civilFromDays(epochDays: number): { year: number; month: number; day: number } {
  const shifted = epochDays + 719468;
  const era = Math.floor(shifted / 146097);
  const dayOfEra = shifted - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  const year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthPrime = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthPrime + 2) / 5) + 1;
  const month = monthPrime < 10 ? monthPrime + 3 : monthPrime - 9;
  return { year: month <= 2 ? year + 1 : year, month, day };
}

export function parseDate(input: string): Result<DateData> {
  const match = DATE_PATTERN.exec(input);
  if (!match) return err("Expected an ISO calendar date in YYYY-MM-DD form.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999) return err("Expected a year from 0001 to 9999.");
  if (month < 1 || month > 12) return err("Expected a month from 01 to 12.");
  const monthLength = daysInMonth(year, month);
  if (day < 1 || day > monthLength)
    return err(`Expected a day from 01 to ${monthLength} for this month.`);

  const epochDays = daysFromCivil(year, month, day);
  const weekdayIndex = mod(epochDays + 4, 7);
  const isoWeekday = weekdayIndex === 0 ? 7 : weekdayIndex;
  const thursdayEpochDays = epochDays + (4 - isoWeekday);
  const isoWeekYear = civilFromDays(thursdayEpochDays).year;
  const firstThursday = firstIsoThursdayEpochDays(isoWeekYear);
  const isoWeek = Math.floor((thursdayEpochDays - firstThursday) / 7) + 1;
  const leap = isLeapYear(year);
  const dayOfYear = epochDays - daysFromCivil(year, 1, 1) + 1;

  return ok({
    canonical: input,
    year,
    month,
    day,
    weekday: WEEKDAYS[weekdayIndex] ?? "Unknown",
    weekdayIndex,
    isLeapYear: leap,
    isLeapDay: month === 2 && day === 29,
    dayOfYear,
    daysInMonth: monthLength,
    daysInYear: leap ? 366 : 365,
    epochDays,
    julianDayNumber: epochDays + 2440588,
    isoWeekYear,
    isoWeek,
    isoWeekday,
    quarter: Math.floor((month - 1) / 3) + 1,
    daysRemainingInYear: (leap ? 366 : 365) - dayOfYear,
    daysRemainingInMonth: monthLength - day,
    modifiedJulianDay: epochDays + 40587,
    rataDie: epochDays + 719163,
    ordinalDate: `${input.slice(0, 4)}-${String(dayOfYear).padStart(3, "0")}`,
    previousDay: formatCivil(civilFromDays(epochDays - 1)),
    nextDay: formatCivil(civilFromDays(epochDays + 1)),
    monthName: MONTH_NAMES[month - 1] ?? "Unknown",
    daysSinceYearStart: dayOfYear - 1,
    isWeekend: weekdayIndex === 0 || weekdayIndex === 6,
    weekOfMonth: Math.floor((day - 1) / 7) + 1,
    isoWeeksInYear: isoWeeksInYear(isoWeekYear),
    century: Math.floor((year - 1) / 100) + 1,
    japaneseHoliday: japaneseHoliday(year, month, day),
    sexagenaryYear: sexagenary(mod(year - 4, 60)),
    sexagenaryDay: sexagenary(mod(epochDays - daysFromCivil(2000, 1, 1) + 54, 60)),
    solarTerm: solarTermOf(year, epochDays),
    lunarDate: intlDate(year, month, day, "en-u-ca-chinese", {
      month: "long",
      day: "numeric",
    }),
    japaneseEra: intlDate(year, month, day, "ja-JP-u-ca-japanese", {
      era: "long",
      year: "numeric",
    }),
    julianDateMidnight: epochDays + 2440588 - 0.5,
    julianDateNoon: epochDays + 2440588,
    isoWeekDate: `${String(isoWeekYear).padStart(4, "0")}-W${String(isoWeek).padStart(2, "0")}-${isoWeekday}`,
    daysSince2000: epochDays - daysFromCivil(2000, 1, 1),
    daysSinceYearOne: epochDays - daysFromCivil(1, 1, 1),
    easterSunday: formatCivil(civilFromDays(westernEasterEpochDays(year))),
    orthodoxEaster: formatCivil(civilFromDays(orthodoxEasterEpochDays(year))),
    nthWeekdayOfMonth: `${ordinal(Math.floor((day - 1) / 7) + 1)} ${WEEKDAYS[weekdayIndex]} of ${MONTH_NAMES[month - 1]}`,
    isLastWeekdayOfMonth: day + 7 > monthLength,
    unixTimestampMidnightUtc: epochDays * 86400,
    excelSerial: excelSerialOf(epochDays, year, month),
    gpsWeek: Math.floor((epochDays - daysFromCivil(1980, 1, 6)) / 7),
    gpsDayOfWeek: mod(epochDays - daysFromCivil(1980, 1, 6), 7),
    julianCalendarDate: formatCivil(julianCivilFromEpochDays(epochDays)),
    gregorianJulianDifference: julianEpochDays(year, month, day) - epochDays,
    zodiacAnimal: ZODIAC_ANIMALS[mod(year - 4, 12)]!,
    zodiacSign: zodiacSignOf(month, day),
    season: [
      "Winter",
      "Winter",
      "Spring",
      "Spring",
      "Spring",
      "Summer",
      "Summer",
      "Summer",
      "Autumn",
      "Autumn",
      "Autumn",
      "Winter",
    ][month - 1]!,
    isFriday13th: weekdayIndex === 5 && day === 13,
    ...nextFriday13thOf(epochDays),
    moonAgeApprox: moonAgeApprox(epochDays),
    moonIlluminationApprox:
      (1 - Math.cos((2 * Math.PI * moonAgeApprox(epochDays)) / 29.530588853)) / 2,
    otherCalendars: {
      islamic: intlCalendar(year, month, day, "islamic"),
      hebrew: intlCalendar(year, month, day, "hebrew"),
      persian: intlCalendar(year, month, day, "persian"),
      buddhist: intlCalendar(year, month, day, "buddhist"),
      indian: intlCalendar(year, month, day, "indian"),
      coptic: intlCalendar(year, month, day, "coptic"),
      ethiopic: intlCalendar(year, month, day, "ethiopic"),
    },
  });
}

const STEMS = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";

export function sexagenary(index: number): string {
  return `${STEMS[index % 10]}${BRANCHES[index % 12]}`;
}

/**
 * 二十四節気 dates by the standard approximation used for the equinoxes:
 * each term falls on a fixed day computed from a 1980 base day plus
 * 0.242194 per year minus leap corrections. Valid 1980-2099; the result
 * can differ from the official almanac by a day near midnight boundaries.
 */
const SOLAR_TERMS: readonly (readonly [string, number, number])[] = [
  // [name, month, base day in 1980] in calendar order starting 小寒.
  ["小寒", 1, 6],
  ["大寒", 1, 20],
  ["立春", 2, 4],
  ["雨水", 2, 19],
  ["啓蟄", 3, 6],
  ["春分", 3, 20],
  ["清明", 4, 5],
  ["穀雨", 4, 20],
  ["立夏", 5, 6],
  ["小満", 5, 21],
  ["芒種", 6, 6],
  ["夏至", 6, 21],
  ["小暑", 7, 7],
  ["大暑", 7, 23],
  ["立秋", 8, 8],
  ["処暑", 8, 23],
  ["白露", 9, 8],
  ["秋分", 9, 23],
  ["寒露", 10, 8],
  ["霜降", 10, 23],
  ["立冬", 11, 7],
  ["小雪", 11, 22],
  ["大雪", 12, 7],
  ["冬至", 12, 22],
];

export function solarTermDate(year: number, termIndex: number): number {
  const [, month, baseDay] = SOLAR_TERMS[termIndex]!;
  const day = Math.floor(baseDay + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);
  return daysFromCivil(year, month, day);
}

function solarTermOf(year: number, epochDays: number): DateData["solarTerm"] {
  if (year < 1980 || year > 2099) return null;
  const terms: { name: string; epoch: number }[] = [];
  for (const y of [year - 1, year, year + 1])
    SOLAR_TERMS.forEach(([name], i) => terms.push({ name, epoch: solarTermDate(y, i) }));
  terms.sort((a, b) => a.epoch - b.epoch);
  const currentIndex = terms.findLastIndex((t) => t.epoch <= epochDays);
  if (currentIndex < 0 || currentIndex + 1 >= terms.length) return null;
  const current = terms[currentIndex]!;
  const next = terms[currentIndex + 1]!;
  return {
    current: current.name,
    currentDate: formatCivil(civilFromDays(current.epoch)),
    next: next.name,
    nextDate: formatCivil(civilFromDays(next.epoch)),
    daysSinceCurrent: epochDays - current.epoch,
  };
}

/** Intl calendar conversion at UTC noon; null when Intl lacks the calendar. */
function intlDate(
  year: number,
  month: number,
  day: number,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string | null {
  if (year < 1900 || year > 2100) return null;
  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
      Date.UTC(year, month - 1, day, 12),
    );
  } catch {
    return null;
  }
}

function firstIsoThursdayEpochDays(isoYear: number): number {
  const januaryFourth = daysFromCivil(isoYear, 1, 4);
  const weekdayIndex = mod(januaryFourth + 4, 7);
  const isoWeekday = weekdayIndex === 0 ? 7 : weekdayIndex;
  return januaryFourth + (4 - isoWeekday);
}

function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function formatCivil(civil: { year: number; month: number; day: number }): string {
  return `${String(civil.year).padStart(4, "0")}-${String(civil.month).padStart(2, "0")}-${String(civil.day).padStart(2, "0")}`;
}

/** 52 or 53: an ISO year has 53 weeks iff it starts on Thursday, or is a leap year starting on Wednesday. */
function isoWeeksInYear(isoYear: number): number {
  const januaryFirstWeekday = mod(daysFromCivil(isoYear, 1, 1) + 4, 7);
  return januaryFirstWeekday === 4 || (januaryFirstWeekday === 3 && isLeapYear(isoYear)) ? 53 : 52;
}

/**
 * Japanese national holidays under the current National Holidays Act,
 * computed rather than table-driven. Valid for 2022-2099: the equinox
 * day formulas are the standard approximations for 1980-2099, and the
 * holiday set (including Mountain Day and the February 23 Emperor's
 * Birthday, without the 2020-2021 Olympic exceptions) is the current one.
 * Returns the holiday name, "振替休日" for a substitute holiday when a
 * holiday falls on Sunday, "国民の休日" for a weekday sandwiched between
 * two holidays, or null.
 */
export function japaneseHoliday(year: number, month: number, day: number): string | null {
  if (year < 2022 || year > 2099) return null;
  const holidays = japaneseHolidaysOfYear(year);
  return holidays.get(`${month}-${day}`) ?? null;
}

function japaneseHolidaysOfYear(year: number): Map<string, string> {
  const holidays = new Map<string, string>();
  const add = (month: number, day: number, name: string) => {
    holidays.set(`${month}-${day}`, name);
  };
  const nthMonday = (month: number, n: number): number => {
    const firstWeekday = mod(daysFromCivil(year, month, 1) + 4, 7);
    const firstMonday = 1 + mod(1 - firstWeekday, 7);
    return firstMonday + (n - 1) * 7;
  };
  add(1, 1, "元日");
  add(1, nthMonday(1, 2), "成人の日");
  add(2, 11, "建国記念の日");
  add(2, 23, "天皇誕生日");
  add(3, vernalEquinoxDay(year), "春分の日");
  add(4, 29, "昭和の日");
  add(5, 3, "憲法記念日");
  add(5, 4, "みどりの日");
  add(5, 5, "こどもの日");
  add(7, nthMonday(7, 3), "海の日");
  add(8, 11, "山の日");
  add(9, nthMonday(9, 3), "敬老の日");
  add(9, autumnalEquinoxDay(year), "秋分の日");
  add(10, nthMonday(10, 2), "スポーツの日");
  add(11, 3, "文化の日");
  add(11, 23, "勤労感謝の日");

  const epochOf = (key: string): number => {
    const [m, d] = key.split("-").map(Number);
    return daysFromCivil(year, m!, d!);
  };
  const keyOfEpoch = (epochDays: number): string => {
    const civil = civilFromDays(epochDays);
    return civil.year === year ? `${civil.month}-${civil.day}` : "";
  };
  // Citizens' holidays: a weekday whose previous and next days are holidays.
  for (const key of Array.from(holidays.keys())) {
    const between = epochOf(key) + 1;
    const betweenKey = keyOfEpoch(between);
    if (
      betweenKey !== "" &&
      !holidays.has(betweenKey) &&
      holidays.has(keyOfEpoch(between + 1)) &&
      mod(between + 4, 7) !== 0
    ) {
      holidays.set(betweenKey, "国民の休日");
    }
  }
  // Substitute holidays: a holiday on Sunday moves to the next day that is
  // not itself a holiday.
  for (const key of Array.from(holidays.keys())) {
    const epochDays = epochOf(key);
    if (mod(epochDays + 4, 7) !== 0) continue;
    let substitute = epochDays + 1;
    while (holidays.has(keyOfEpoch(substitute))) substitute += 1;
    const substituteKey = keyOfEpoch(substitute);
    if (substituteKey !== "") holidays.set(substituteKey, "振替休日");
  }
  return holidays;
}

function vernalEquinoxDay(year: number): number {
  return Math.floor(20.8431 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);
}

function autumnalEquinoxDay(year: number): number {
  return Math.floor(23.2488 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);
}

/**
 * Inverse of the ISO week date: civil date for an ISO week-year, week
 * (1..52/53), and weekday (1 = Monday .. 7 = Sunday). Null when the week
 * does not exist in that ISO year.
 */
export function civilFromIsoWeekDate(
  isoWeekYear: number,
  isoWeek: number,
  isoWeekday: number,
): { year: number; month: number; day: number } | null {
  if (isoWeekday < 1 || isoWeekday > 7) return null;
  if (isoWeek < 1 || isoWeek > isoWeeksInYear(isoWeekYear)) return null;
  const firstThursday = firstIsoThursdayEpochDays(isoWeekYear);
  // Thursday of week 1 has ISO weekday 4; step to the requested weekday.
  const epochDays = firstThursday + (isoWeek - 1) * 7 + (isoWeekday - 4);
  return civilFromDays(epochDays);
}

function ordinal(n: number): string {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
}

/** Anonymous Gregorian computus; returns Easter Sunday as epoch days. */
function westernEasterEpochDays(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = mod(19 * a + b - d - g + 15, 30);
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = mod(32 + 2 * e + 2 * i - h - k, 7);
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = mod(h + l - 7 * m + 114, 31) + 1;
  return daysFromCivil(year, month, day);
}

/** Julian computus; returns Orthodox Easter as Gregorian epoch days. */
function orthodoxEasterEpochDays(year: number): number {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = mod(19 * c + 15, 30);
  const e = mod(2 * a + 4 * b - d + 34, 7);
  const month = Math.floor((d + e + 114) / 31);
  const day = mod(d + e + 114, 31) + 1;
  return julianEpochDays(year, month, day);
}

/** Epoch days (1970-01-01 = 0) of a date read in the Julian calendar. */
export function julianEpochDays(year: number, month: number, day: number): number {
  // Julian day number for a Julian-calendar date, minus JDN of 1970-01-01.
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jdn = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
  return jdn - 2440588;
}

/** Inverse: Julian-calendar reading of an epoch day. */
export function julianCivilFromEpochDays(epochDays: number): {
  year: number;
  month: number;
  day: number;
} {
  const jdn = epochDays + 2440588;
  const c = jdn + 32082;
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

/** Excel 1900 date system serial; includes the fictitious 1900-02-29. */
function excelSerialOf(epochDays: number, year: number, month: number): number | null {
  if (year < 1900) return null;
  const base = daysFromCivil(1899, 12, 31);
  const serial = epochDays - base;
  // Excel counts a non-existent 1900-02-29, shifting 1900-03-01 onward by 1.
  return year > 1900 || month > 2 ? serial + 1 : serial;
}

const ZODIAC_ANIMALS = [
  "Rat (子)",
  "Ox (丑)",
  "Tiger (寅)",
  "Rabbit (卯)",
  "Dragon (辰)",
  "Snake (巳)",
  "Horse (午)",
  "Goat (未)",
  "Monkey (申)",
  "Rooster (酉)",
  "Dog (戌)",
  "Pig (亥)",
] as const;

/** Mean moon age: synodic month 29.530588853 d from 2000-01-06 new moon. */
function moonAgeApprox(epochDays: number): number {
  const synodic = 29.530588853;
  const since = epochDays - daysFromCivil(2000, 1, 6);
  return ((since % synodic) + synodic) % synodic;
}

function intlCalendar(year: number, month: number, day: number, calendar: string): string | null {
  return intlDate(year, month, day, `en-u-ca-${calendar}`, { dateStyle: "long" });
}

const ZODIAC_SIGNS: readonly (readonly [number, string])[] = [
  [119, "Capricorn"],
  [218, "Aquarius"],
  [320, "Pisces"],
  [419, "Aries"],
  [520, "Taurus"],
  [620, "Gemini"],
  [722, "Cancer"],
  [822, "Leo"],
  [922, "Virgo"],
  [1022, "Libra"],
  [1121, "Scorpio"],
  [1221, "Sagittarius"],
  [1231, "Capricorn"],
];
function zodiacSignOf(month: number, day: number): string {
  const md = month * 100 + day;
  for (const [until, sign] of ZODIAC_SIGNS) if (md <= until) return sign;
  return "Capricorn";
}

function nextFriday13thOf(epochDays: number): {
  nextFriday13th: string;
  daysUntilNextFriday13th: number;
} {
  for (let offset = 1; offset <= 500; offset += 1) {
    const candidate = epochDays + offset;
    if (mod(candidate + 4, 7) !== 5) continue;
    const civil = civilFromDays(candidate);
    if (civil.day !== 13) continue;
    const y = String(civil.year).padStart(4, "0");
    const m = String(civil.month).padStart(2, "0");
    return { nextFriday13th: `${y}-${m}-13`, daysUntilNextFriday13th: offset };
  }
  throw new Error("unreachable: a Friday 13th occurs within 500 days");
}
