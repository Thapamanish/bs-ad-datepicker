# BS / AD Date Picker

A dependency-free TypeScript date picker for Gregorian (AD) and Bikram Sambat (BS). Both calendars use the same responsive popover, year and month selectors, Today button, and keyboard controls.

[Try the live demo](https://thapamanish.github.io/bs-ad-datepicker/demo/)

## Install and run

Build a local package with `npm ci && npm pack`, then install the tarball in your app.

```sh
npm install /path/to/bs-ad-datepicker-0.1.0.tgz
```

Run `npm run demo` from the checkout and open [the playground](http://127.0.0.1:4173/demo/). Run `npm test` for the test suite. The build produces ESM JavaScript, TypeScript declarations, and CSS in `dist/`.

## Use in Vanilla JS or Astro

```ts
import { createDatePicker } from "bs-ad-datepicker";
import "bs-ad-datepicker/styles.css";

const picker = createDatePicker(document.querySelector<HTMLElement>("#date")!, {
  calendar: "bs",
  value: "2083-08-21",
  locale: "ne", // "en" is the default
  onChange: (date) => console.log(date?.iso, date?.equivalent.iso),
});

picker.setCalendar("ad");
```

Mount the picker on the client, such as in an Astro `<script>` or a framework mount hook. Call `destroy()` on unmount. In a plain HTML page, load the built CSS with `<link>` and import `dist/index.js` from a module script.

`getValue()` returns `{ calendar, year, month, day, iso, equivalent }`. The equivalent contains the same date fields in the other calendar. Months are 1-indexed. A cleared field reports `null`. Valid typed dates commit immediately. Invalid text shows an error and preserves the last committed value. Today follows the browser's local date.

The controller also exposes `setValue(value)`, `setMinMax(min, max)`, `open()`, and `close()`. The initial `value`, `min`, and `max` use the active calendar, as do subsequent setter inputs. Calendar switches preserve the selected day and its limits. The limits are inclusive. Programmatic selections clamp to those limits, and `setMinMax()` resets both limits to the supported range. Passing `null` clears a value or resets an individual limit. `onChange` fires when the committed value changes, including through controller methods.

## Web Component

```html
<nepal-date-picker calendar="bs" value="2083-08-21"></nepal-date-picker>
```

Import the same stylesheet and call `defineNepalDatePicker()` from a client module. The element reflects its ISO string in `value`, exposes the structured result through `getValue()`, and emits a bubbling `change` event with that result in `event.detail`. Set `locale="ne"` for Devanagari month and weekday labels.

## Colors and borders

The defaults follow the system light or dark preference. Set `--dp-color-scheme` to `light` or `dark` on an ancestor to override it. Customize the following properties on the picker container or an ancestor.

| Tokens | Purpose |
| --- | --- |
| `--dp-bg`, `--dp-surface`, `--dp-border`, `--dp-radius` | Field, popover, outlines, and corner radius |
| `--dp-text`, `--dp-text-muted`, `--dp-text-disabled`, `--dp-error` | Text and validation |
| `--dp-accent`, `--dp-on-accent`, `--dp-selected-bg`, `--dp-selected-fg`, `--dp-focus`, `--dp-hover`, `--dp-shadow` | Selected, focused, and hovered states and the popover shadow |

## Calendar data and adapters

The built-in range is BS `2000-01-01` through `2099-12-30`, plus the single boundary day `2100-01-01` so the AD range covers `1943-04-14` through `2043-04-14` inclusive. Month lengths through BS 2083 use the corroborated historical table. BS 2084 onward uses projected month lengths that may differ from future official calendars. [Historical table](https://github.com/anishbhimgc/django-bikram-sambat/blob/main/django_bikram_sambat/calendar_data.py) · [Projected table](https://github.com/ashok095/bikram-sambat/blob/main/bikram_sambat/data/calendar_data.py) · [Boundary date](https://www.usemiti.com/month-dates/2100)

Import `BS_MONTH_LENGTHS`, `getMonthLength(calendar, year, month)`, `adToBs(date)`, and `bsToAd(date)` from `bs-ad-datepicker/calendar` for use without the UI. Conversion helpers accept ISO strings or `{ year, month, day }` and return numeric date parts.

Pass `adapters: { getMonthLength, adToBs, bsToAd }` in the picker options to use your own data. Adapter conversions accept and return 1-indexed date parts and must agree with the month lengths. Supply `adRange: { min, max }` in AD when your table covers different dates. A replacement `getMonthLength` by itself rebuilds the default converters from the BS 2000 anchor and requires month lengths for the full built-in range.
