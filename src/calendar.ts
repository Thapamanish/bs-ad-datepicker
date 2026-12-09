import { BS_MONTH_LENGTHS } from "./bs-month-lengths.js";

export { BS_MONTH_LENGTHS };

export type Calendar = "ad" | "bs";

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export type DateInput = string | DateParts;

export interface CalendarDate extends DateParts {
  calendar: Calendar;
  iso: string;
}

export interface DatePickerValue extends CalendarDate {
  equivalent: CalendarDate;
}

export interface CalendarAdapters {
  getMonthLength(calendar: Calendar, year: number, month: number): number;
  adToBs(date: DateParts): DateParts;
  bsToAd(date: DateParts): DateParts;
}

const DAY = 86_400_000;
const firstBs = { year: 2000, month: 1, day: 1 };
const lastBs = { year: 2100, month: 1, day: 1 };
const firstAd = { year: 1943, month: 4, day: 14 };

export function formatISO({ year, month, day }: DateParts): string {
  return [String(year).padStart(4, "0"), String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
}

export function parseISO(input: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  return match ? { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) } : null;
}

export function getMonthLength(calendar: Calendar, year: number, month: number): number {
  if (!Number.isInteger(year) || year < 1 || year > 9999 || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError("Invalid year or month.");
  }
  if (calendar === "bs") {
    const length = BS_MONTH_LENGTHS[year]?.[month - 1];
    if (length === undefined) throw new RangeError("BS month is outside the calendar table.");
    return length;
  }
  if (month === 2) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function checkedDate(
  input: DateInput,
  calendar: Calendar,
  monthLength = getMonthLength,
): DateParts {
  const date = typeof input === "string" ? parseISO(input) : input;
  if (!date || !Number.isInteger(date.year) || date.year < 1 || date.year > 9999 ||
      !Number.isInteger(date.month) || date.month < 1 || date.month > 12 ||
      !Number.isInteger(date.day) || date.day < 1 || date.day > monthLength(calendar, date.year, date.month)) {
    throw new RangeError("Invalid calendar date. Use YYYY-MM-DD.");
  }
  return { year: date.year, month: date.month, day: date.day };
}

export function toDayNumber(date: DateParts): number {
  const utc = new Date(0);
  utc.setUTCFullYear(date.year, date.month - 1, date.day);
  return utc.getTime() / DAY;
}

export function fromDayNumber(day: number): DateParts {
  const utc = new Date(day * DAY);
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() };
}

function createConversions(monthLength: CalendarAdapters["getMonthLength"]) {
  const starts = [0];
  for (let year = firstBs.year; year < lastBs.year; year++) {
    for (let month = 1; month <= 12; month++) {
      const length = monthLength("bs", year, month);
      if (!Number.isInteger(length) || length < 29 || length > 32) {
        throw new RangeError("BS months must contain 29 to 32 days.");
      }
      starts.push(starts[starts.length - 1] + length);
    }
  }
  const anchor = toDayNumber(firstAd);
  const finalOffset = starts[starts.length - 1];

  return {
    bsToAd(input: DateInput): DateParts {
      const bs = checkedDate(input, "bs", monthLength);
      const index = (bs.year - firstBs.year) * 12 + bs.month - 1;
      const offset = starts[index] + bs.day - 1;
      if (!Number.isFinite(offset) || offset > finalOffset) throw new RangeError("BS date is outside the conversion range.");
      return fromDayNumber(anchor + offset);
    },
    adToBs(input: DateInput): DateParts {
      const offset = toDayNumber(checkedDate(input, "ad")) - anchor;
      if (offset < 0 || offset > finalOffset) throw new RangeError("AD date is outside the conversion range.");
      let low = 0;
      let high = starts.length;
      while (low + 1 < high) {
        const mid = Math.floor((low + high) / 2);
        if (starts[mid] <= offset) low = mid;
        else high = mid;
      }
      return { year: firstBs.year + Math.floor(low / 12), month: low % 12 + 1, day: offset - starts[low] + 1 };
    },
  };
}

export const { adToBs, bsToAd } = createConversions(getMonthLength);

export const DEFAULT_AD_RANGE = Object.freeze({ min: formatISO(firstAd), max: formatISO(bsToAd(lastBs)) });

export function createCalendarEngine(overrides?: Partial<CalendarAdapters>, adRange?: { min: DateInput; max: DateInput }) {
  const monthLength = overrides?.getMonthLength ?? getMonthLength;
  const conversions = overrides?.getMonthLength && (!overrides.adToBs || !overrides.bsToAd)
    ? createConversions(monthLength)
    : { adToBs, bsToAd };
  const toBs = overrides?.adToBs ?? conversions.adToBs;
  const toAd = overrides?.bsToAd ?? conversions.bsToAd;

  function dayNumber(input: DateInput, calendar: Calendar): number {
    const date = checkedDate(input, calendar, monthLength);
    return toDayNumber(calendar === "ad" ? date : checkedDate(toAd(date), "ad"));
  }

  function dateAt(day: number, calendar: Calendar): DateParts {
    const ad = fromDayNumber(day);
    return calendar === "ad" ? ad : toBs(ad);
  }

  const min = dayNumber(adRange?.min ?? toAd(firstBs), "ad");
  const max = dayNumber(adRange?.max ?? toAd(lastBs), "ad");
  if (min > max) throw new RangeError("The calendar range must be in chronological order.");

  function valueAt(day: number, calendar: Calendar): DatePickerValue {
    const ad = dateAt(day, "ad");
    const bs = dateAt(day, "bs");
    const adDate: CalendarDate = { ...ad, calendar: "ad", iso: formatISO(ad) };
    const bsDate: CalendarDate = { ...bs, calendar: "bs", iso: formatISO(bs) };
    return calendar === "ad" ? { ...adDate, equivalent: bsDate } : { ...bsDate, equivalent: adDate };
  }

  return { getMonthLength: monthLength, min, max, dayNumber, dateAt, valueAt };
}
