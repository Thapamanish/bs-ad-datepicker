import { checkedDate, formatISO, toDayNumber } from "./calendar.js";
import type { Calendar, DateInput, DateParts, createCalendarEngine } from "./calendar.js";

export function boundsFor(
  engine: ReturnType<typeof createCalendarEngine>,
  calendar: Calendar,
  min?: DateInput | null,
  max?: DateInput | null,
) {
  function bound(input: DateInput) {
    const date = checkedDate(input, calendar, engine.getMonthLength);
    const iso = formatISO(date);
    if (calendar === "bs") {
      if (iso < formatISO(engine.dateAt(engine.min, "bs"))) return -Infinity;
      if (iso > formatISO(engine.dateAt(engine.max, "bs"))) return Infinity;
    }
    return engine.dayNumber(date, calendar);
  }

  const lower = Math.max(min == null ? engine.min : bound(min), engine.min);
  const upper = Math.min(max == null ? engine.max : bound(max), engine.max);
  if (lower > upper) throw new RangeError("Date limits must overlap the calendar range and be in chronological order.");
  return { min: lower, max: upper };
}

type Bounds = ReturnType<typeof boundsFor>;

export function clampDay(day: number, { min, max }: Bounds): number {
  return Math.max(min, Math.min(max, day));
}

export function readPickerDate(
  engine: ReturnType<typeof createCalendarEngine>,
  calendar: Calendar,
  bounds: Bounds,
  input: DateInput,
  clamp: boolean,
): number {
  const date = checkedDate(input, calendar, engine.getMonthLength);
  const iso = formatISO(date);
  const { min, max } = bounds;
  if (iso < formatISO(engine.dateAt(min, calendar))) {
    if (clamp) return min;
    throw new RangeError("Date is before the minimum.");
  }
  if (iso > formatISO(engine.dateAt(max, calendar))) {
    if (clamp) return max;
    throw new RangeError("Date is after the maximum.");
  }
  return engine.dayNumber(date, calendar);
}

export function validateManualInput(
  engine: ReturnType<typeof createCalendarEngine>,
  calendar: Calendar,
  bounds: Bounds,
  text: string,
): { day: number | null; error: string } {
  if (!text) return { day: null, error: "" };
  let date: DateParts;
  try {
    date = checkedDate(text, calendar, engine.getMonthLength);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { day: null, error: "Enter a valid date in YYYY-MM-DD format." };
  }
  try {
    return { day: readPickerDate(engine, calendar, bounds, date, false), error: "" };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    const min = formatISO(engine.dateAt(bounds.min, calendar));
    const max = formatISO(engine.dateAt(bounds.max, calendar));
    return { day: null, error: `Enter a date from ${min} to ${max}.` };
  }
}

export function localToday(): number {
  const now = new Date();
  return toDayNumber({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}

export function weekday(day: number): number {
  return ((day + 4) % 7 + 7) % 7;
}

export function monthIndex({ year, month }: DateParts): number {
  return year * 12 + month - 1;
}

export function monthParts(index: number) {
  return { year: Math.floor(index / 12), month: index % 12 + 1 };
}
