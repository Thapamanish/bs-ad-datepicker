import assert from "node:assert/strict";
import test from "node:test";
import {
  BS_MONTH_LENGTHS, DEFAULT_AD_RANGE, adToBs, bsToAd, createCalendarEngine, formatISO, getMonthLength,
} from "bs-ad-datepicker";
import { boundsFor, clampDay, readPickerDate, validateManualInput } from "../dist/date-state.js";

const engine = createCalendarEngine();
const iso = (value) => formatISO(value);

test("AD February follows Gregorian century and leap-year rules", () => {
  assert.equal(getMonthLength("ad", 2000, 2), 29);
  assert.equal(getMonthLength("ad", 2024, 2), 29);
  assert.equal(getMonthLength("ad", 2100, 2), 28);
  assert.doesNotThrow(() => adToBs("2000-02-29"));
  assert.doesNotThrow(() => adToBs("2024-02-29"));
  assert.throws(() => adToBs("2023-02-29"), RangeError);
  assert.throws(() => engine.dayNumber("2100-02-29", "ad"), RangeError);
});

test("BS 29- and 32-day months turn over on consecutive days", () => {
  for (const [last, next] of [
    ["2000-02-32", "2000-03-01"],
    ["2000-09-29", "2000-10-01"],
    ["2000-12-31", "2001-01-01"],
  ]) {
    assert.equal(engine.dayNumber(next, "bs") - engine.dayNumber(last, "bs"), 1);
    assert.equal(iso(adToBs(bsToAd(last))), last);
    assert.equal(iso(adToBs(bsToAd(next))), next);
  }
  assert.throws(() => bsToAd("2000-09-30"), RangeError);
  assert.throws(() => bsToAd("2000-02-33"), RangeError);
});

test("the entire range round-trips without gaps, from a known anchor", () => {
  assert.deepEqual(DEFAULT_AD_RANGE, { min: "1943-04-14", max: "2043-04-14" });
  assert.equal(iso(adToBs(DEFAULT_AD_RANGE.min)), "2000-01-01");
  assert.equal(iso(adToBs(DEFAULT_AD_RANGE.max)), "2100-01-01");
  assert.equal(iso(bsToAd("2099-12-30")), "2043-04-13");
  assert.equal(iso(bsToAd("2080-01-01")), "2023-04-14");
  assert.equal(iso(bsToAd("2081-01-01")), "2024-04-13");
  assert.equal(iso(bsToAd("2082-01-01")), "2025-04-14");
  assert.equal(iso(bsToAd("2083-01-01")), "2026-04-14");
  assert.throws(() => adToBs("1943-04-13"), RangeError);
  assert.throws(() => adToBs("2043-04-15"), RangeError);
  assert.throws(() => bsToAd("2100-01-02"), RangeError);
  const months = Object.entries(BS_MONTH_LENGTHS).filter(([year]) => Number(year) <= 2099);
  assert.equal(months.length, 100);
  for (const [, lengths] of months) {
    assert.equal(lengths.length, 12);
    assert(lengths.every((days) => days >= 29 && days <= 32));
    assert([365, 366].includes(lengths.reduce((sum, days) => sum + days, 0)));
  }
  for (let day = engine.min; day <= engine.max; day++) {
    const ad = engine.dateAt(day, "ad");
    const bs = adToBs(ad);
    assert.deepEqual(bsToAd(bs), ad);
    assert.equal(engine.dayNumber(bs, "bs"), day);
  }
});

test("each BS New Year matches the published Gregorian start date", () => {
  // April day numbers from the Miti month reference, the मिति annual catalogue,
  // and Hamro Calendar's projected month grids. See README for the source ranges.
  const aprilDays = [
    14, 13, 13, 13, 14, 13, 13, 13, 14, 13, // BS 2000–2009
    13, 13, 14, 13, 13, 13, 14, 13, 13, 13, // BS 2010–2019
    14, 13, 13, 13, 14, 13, 13, 14, 14, 13, // BS 2020–2029
    13, 14, 14, 13, 13, 14, 14, 13, 13, 14, // BS 2030–2039
    14, 13, 13, 14, 14, 13, 13, 14, 14, 13, // BS 2040–2049
    13, 14, 14, 13, 13, 14, 14, 13, 14, 14, // BS 2050–2059
    14, 13, 14, 14, 14, 13, 14, 14, 14, 13, // BS 2060–2069
    14, 14, 14, 13, 14, 14, 14, 13, 14, 14, // BS 2070–2079
    14, 13, 14, 14, 14, 14, 14, 14, 14, 14, // BS 2080–2089
    14, 14, 14, 14, 14, 14, 14, 14, 14, 14, // BS 2090–2099
    14, // BS 2100
  ];
  aprilDays.forEach((day, index) => {
    const year = 2000 + index;
    assert.deepEqual(bsToAd({ year, month: 1, day: 1 }), { year: year - 57, month: 4, day }, `BS ${year}`);
  });
});

test("programmatic values and existing selections clamp to inclusive limits", () => {
  const bounds = boundsFor(engine, "ad", "2024-02-05", "2024-02-23");
  const earlier = engine.dayNumber("2024-02-01", "ad");
  const later = engine.dayNumber("2024-02-29", "ad");
  assert.equal(clampDay(earlier, bounds), bounds.min);
  assert.equal(clampDay(later, bounds), bounds.max);
  assert.equal(readPickerDate(engine, "ad", bounds, "1900-01-01", true), bounds.min);
  assert.equal(readPickerDate(engine, "bs", bounds, "2099-12-30", true), bounds.max);
  assert.equal(readPickerDate(engine, "ad", bounds, "2024-02-23", false), bounds.max);
  assert.throws(() => boundsFor(engine, "ad", "2024-02-23", "2024-02-05"), RangeError);
  assert.throws(() => boundsFor(engine, "ad", "1900-01-01", "1900-01-02"), RangeError);
});

test("manual input validates real dates and range without clamping", () => {
  const bounds = boundsFor(engine, "ad", "2024-02-15", "2024-03-05");
  for (const text of ["2024-2-15", "2024-02", "2024-02-30", "2024-00-01", "2023-02-29", "2024-02-29xx"]) {
    assert.deepEqual(validateManualInput(engine, "ad", bounds, text), {
      day: null,
      error: "Enter a valid date in YYYY-MM-DD format.",
    });
  }
  assert.deepEqual(validateManualInput(engine, "ad", bounds, "2024-03-06"), {
    day: null,
    error: "Enter a date from 2024-02-15 to 2024-03-05.",
  });
  assert.deepEqual(validateManualInput(engine, "ad", bounds, "2024-02-29"), {
    day: engine.dayNumber("2024-02-29", "ad"), error: "",
  });
  assert.deepEqual(validateManualInput(engine, "ad", bounds, ""), { day: null, error: "" });
  const bsBounds = boundsFor(engine, "bs");
  assert.equal(validateManualInput(engine, "bs", bsBounds, "2000-02-32").error, "");
  assert.match(validateManualInput(engine, "bs", bsBounds, "2000-09-30").error, /valid date/);
});

test("a custom BS month-length adapter drives validation and conversion", () => {
  const custom = createCalendarEngine({
    getMonthLength(calendar, year, month) {
      if (calendar === "bs" && year === 2000 && month === 1) return 31;
      if (calendar === "bs" && year === 2000 && month === 2) return 31;
      return getMonthLength(calendar, year, month);
    },
  });
  assert.equal(iso(custom.dateAt(custom.min + 30, "bs")), "2000-01-31");
  assert.equal(custom.dayNumber("2000-02-01", "bs"), custom.min + 31);
  assert.equal(custom.dayNumber("2000-03-01", "bs"), engine.dayNumber("2000-03-01", "bs"));
  assert.throws(() => custom.dayNumber("2000-02-32", "bs"), RangeError);
});

test("custom conversion adapters can define their own supported range", () => {
  const custom = createCalendarEngine({
    getMonthLength,
    adToBs() { return { year: 2081, month: 1, day: 1 }; },
    bsToAd() { return { year: 2024, month: 4, day: 14 }; },
  }, { min: "2024-04-14", max: "2024-04-14" });
  assert.deepEqual(custom.valueAt(custom.min, "bs"), {
    calendar: "bs", year: 2081, month: 1, day: 1, iso: "2081-01-01",
    equivalent: { calendar: "ad", year: 2024, month: 4, day: 14, iso: "2024-04-14" },
  });
});
