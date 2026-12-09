# BS / AD Date Picker

Pick and convert dates between Bikram Sambat (BS) and Gregorian (AD) with one keyboard-accessible calendar. Built in TypeScript with zero runtime dependencies.

[Open the live demo](https://thapamanish.github.io/bs-ad-datepicker/demo/) · [Add the picker to an app](#quick-start) · [Convert dates without a picker](#convert-dates-without-a-picker)

[![Gregorian calendar open beside a Bikram Sambat field showing the equivalent date](https://raw.githubusercontent.com/Thapamanish/bs-ad-datepicker/main/docs/demo.webp)](https://thapamanish.github.io/bs-ad-datepicker/demo/)

- Jump straight to a year or month, select Today, or enter a date in `YYYY-MM-DD` format.
- Switch calendars and keep the same selected day. Each change includes the equivalent date.
- Use English or Nepali month and weekday labels. The calendar adapts to narrow screens and follows the system color scheme.

## Quick start

Use Node.js and npm. CI uses Node.js 24. From a checkout of this repository, build a package tarball.

```sh
npm ci
npm pack
```

In your application, install the tarball using the filename reported by `npm pack`.

```sh
npm install /path/to/bs-ad-datepicker-0.1.0.tgz
```

To try the picker locally first, run `npm run demo` in the checkout and open [the local demo](http://127.0.0.1:4173/demo/). The demo server uses Python 3.

Add a container such as `<div id="birth-date"></div>`. In Astro or another framework, run this code on the client after the container mounts.

```ts
import { createDatePicker } from "bs-ad-datepicker";
import "bs-ad-datepicker/styles.css";

const picker = createDatePicker(document.querySelector<HTMLElement>("#birth-date")!, {
  calendar: "bs",
  value: "2083-08-21",
  label: "Birth date",
  onChange: (date) => console.log(date?.iso, date?.equivalent.iso),
});

picker.setCalendar("ad");
```

Call `destroy()` on unmount. For a plain HTML page, load the built `dist/styles.css` with `<link>` and import `dist/index.js` in a module script.

| Method | Behavior |
| --- | --- |
| `getValue()` | Returns the committed date and its equivalent, or `null` when empty. |
| `setValue(value)` | Accepts an ISO string or 1-indexed date parts in the active calendar. Valid dates clamp to the limits. Pass `null` to clear. |
| `setCalendar("ad" \| "bs")` | Converts the selected day and keeps the same inclusive limits. |
| `setMinMax(min, max)` | Sets inclusive limits in the active calendar. Omit a bound to use the corresponding limit of the built-in range. |
| `open()`, `close()`, `destroy()` | Manages the popover and removes the picker on unmount. |

A committed value has `calendar`, `year`, `month`, `day`, `iso`, and an `equivalent` object with the same date fields. Valid typing commits immediately. An invalid entry displays an error and preserves the last committed date. Today follows the browser’s local date.

## Web Component

```html
<nepal-date-picker calendar="bs" value="2083-08-21" locale="ne"></nepal-date-picker>
```

Register the element in your client module.

```ts
import { defineNepalDatePicker } from "bs-ad-datepicker";
import "bs-ad-datepicker/styles.css";

defineNepalDatePicker();
```

Listen for the bubbling `change` event and read its structured value from `event.detail`. The element reflects the active ISO date in its `value` attribute. Use `locale: "ne"` in the vanilla API for the same Devanagari labels.

<img width="370" alt="Bikram Sambat calendar with Nepali month and weekday labels in dark mode" src="https://raw.githubusercontent.com/Thapamanish/bs-ad-datepicker/main/docs/nepali-labels.jpg">

## Theming

The picker has light and dark defaults. Set these CSS custom properties on the container or an ancestor.

| Tokens | Controls |
| --- | --- |
| `--dp-color-scheme` | Forces `light` or `dark`. |
| `--dp-bg`, `--dp-surface`, `--dp-border`, `--dp-radius` | Field and popover surfaces, borders, and corners. |
| `--dp-text`, `--dp-text-muted`, `--dp-text-disabled`, `--dp-error` | Text and validation. |
| `--dp-accent`, `--dp-on-accent`, `--dp-selected-bg`, `--dp-selected-fg` | Accent and selected state. |
| `--dp-focus`, `--dp-hover`, `--dp-shadow` | Focus, hover, and popover shadow. |

## Calendar coverage and sources

The bundled table covers BS 2000–2099 and the first day of BS 2100, corresponding to **1943-04-14 through 2043-04-14 AD**, inclusive.

- **BS 2000** uses the published month-by-month Gregorian date ranges. [Miti month reference](https://www.usemiti.com/month-dates/2000)
- **BS 2001–2083** uses month lengths transcribed from published Nepali calendars by मिति (Yarsa Himalaya), adapted into a TypeScript lookup table under CC BY 4.0. [मिति source catalogue](https://miti.yarsahimalaya.com/source) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **BS 2084 onward** uses projected month lengths reconstructed from Hamro Calendar’s public month grids. These projections may change when the Nepal Panchanga Nirnayak Bikash Samiti publishes the corresponding calendar. [First projected year](https://hamrocalendar.com/en/2084/baishakh) · [Last projected year](https://hamrocalendar.com/en/2099/chaitra) · [Calendar authority](https://www.nepalpanchanga.com/)

## Convert dates without a picker

```ts
import { adToBs, bsToAd } from "bs-ad-datepicker/calendar";

adToBs("2026-12-07"); // { year: 2083, month: 8, day: 21 }
bsToAd("2083-08-21"); // { year: 2026, month: 12, day: 7 }
```

These functions accept ISO strings or `{ year, month, day }` objects and return date parts with 1-indexed months and days. The calendar module also exports `getMonthLength(calendar, year, month)` and `BS_MONTH_LENGTHS`.

To use your own calendar data, pass `adapters: { getMonthLength, adToBs, bsToAd }`. The two converters accept and return date parts and must agree with the month lengths. Supply `adRange: { min, max }` if your adapters cover a different range. A standalone month-length override rebuilds the default converters from the BS 2000 anchor and needs month lengths for the full built-in range.

## Development

- `npm run demo` builds the package and runs the [local playground](http://127.0.0.1:4173/demo/).
- `npm test` builds the package and checks rollover, leap years, input validation, date limits, and bidirectional conversion for every supported day.
- `npm run build` produces ESM, TypeScript declarations, and the stylesheet in `dist/`.
