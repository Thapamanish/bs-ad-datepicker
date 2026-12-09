# BS / AD Date Picker

Pick and convert dates between Bikram Sambat (BS) and Gregorian (AD) with one keyboard-accessible calendar. Built in TypeScript with zero runtime dependencies.

[Open the live demo](https://thapamanish.github.io/bs-ad-datepicker/demo/)

[![Date picker demo showing the Gregorian calendar open beside the Bikram Sambat field and its equivalent date](docs/demo.webp)](https://thapamanish.github.io/bs-ad-datepicker/demo/)

- Jump straight to a year or month, select Today, or enter a date in `YYYY-MM-DD` format.
- Switch calendars and keep the same selected day. Each change includes the equivalent date.
- Use English or Nepali month and weekday labels. The calendar adapts to narrow screens and follows the system color scheme.

## Quick start

From the repository, run `npm ci && npm pack`. Install the tarball in your application.

```sh
npm install /path/to/bs-ad-datepicker-0.1.0.tgz
```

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

Import the stylesheet and call `defineNepalDatePicker()` from a client module. Listen for the bubbling `change` event and read its structured value from `event.detail`. The element reflects the active ISO date in its `value` attribute. Use `locale: "ne"` in the vanilla API for the same Devanagari labels.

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

For date conversion without the picker, import `adToBs(date)`, `bsToAd(date)`, `getMonthLength(calendar, year, month)`, or `BS_MONTH_LENGTHS` from `bs-ad-datepicker/calendar`. The conversion functions accept ISO strings or `{ year, month, day }` and return 1-indexed date parts.

To use your own calendar data, pass `adapters: { getMonthLength, adToBs, bsToAd }`. The two converters accept and return date parts and must agree with the month lengths. Supply `adRange: { min, max }` if your adapters cover a different range. A standalone month-length override rebuilds the default converters from the BS 2000 anchor and needs month lengths for the full built-in range.

## Development

- `npm run demo` builds the package and runs the [local playground](http://127.0.0.1:4173/demo/).
- `npm test` builds the package and checks rollover, leap years, input validation, date limits, and bidirectional conversion for every supported day.
- `npm run build` produces ESM, TypeScript declarations, and the stylesheet in `dist/`.
