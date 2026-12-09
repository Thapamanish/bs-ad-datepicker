import { createCalendarEngine, formatISO } from "./calendar.js";
import type { Calendar, CalendarAdapters, DateInput, DatePickerValue } from "./calendar.js";
import { boundsFor, clampDay, localToday, monthIndex, monthParts, readPickerDate, validateManualInput, weekday } from "./date-state.js";

export interface DatePickerOptions {
  calendar?: Calendar;
  value?: DateInput | null;
  min?: DateInput | null;
  max?: DateInput | null;
  locale?: "en" | "ne";
  label?: string;
  adapters?: Partial<CalendarAdapters>;
  adRange?: { min: DateInput; max: DateInput };
  onChange?: (value: DatePickerValue | null) => void;
}

export interface DatePicker {
  getValue(): DatePickerValue | null;
  setValue(value: DateInput | null): void;
  setCalendar(calendar: Calendar): void;
  setMinMax(min?: DateInput | null, max?: DateInput | null): void;
  open(): void;
  close(): void;
  destroy(): void;
}

const englishMonths = {
  ad: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  bs: ["Baishakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"],
};

const nepaliMonths = {
  ad: ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"],
  bs: ["वैशाख", "जेठ", "असार", "श्रावण", "भाद्र", "आश्विन", "कार्तिक", "मंसिर", "पौष", "माघ", "फाल्गुन", "चैत्र"],
};

const englishWeekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const nepaliWeekdays = ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"];
const nepaliShortDays = ["आइत", "सोम", "मंगल", "बुध", "बिही", "शुक्र", "शनि"];
const arrows: Record<string, number | undefined> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

let pickerCount = 0;

export function createDatePicker(container: HTMLElement, options: DatePickerOptions = {}): DatePicker {
  const doc = container.ownerDocument;
  const win = doc.defaultView;
  const engine = createCalendarEngine(options.adapters, options.adRange);
  const labels = options.locale === "ne" ? nepaliMonths : englishMonths;
  const weekdays = options.locale === "ne" ? nepaliWeekdays : englishWeekdays;
  const events = new AbortController();
  const id = `nepal-dp-${++pickerCount}`;
  let calendar = options.calendar ?? "ad";
  let bounds = boundsFor(engine, calendar, options.min, options.max);
  let selected = options.value == null ? null : readPickerDate(engine, calendar, bounds, options.value, true);
  let today = localToday();
  let activeDay = selected ?? clampDay(today, bounds);
  let opened = false;
  let destroyed = false;
  let focusOnClose: HTMLElement;

  function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, parent?: HTMLElement) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    parent?.append(node);
    return node;
  }

  function button(parent: HTMLElement, className: string, label?: string) {
    const node = element("button", className, parent);
    node.type = "button";
    if (label) node.setAttribute("aria-label", label);
    return node;
  }

  const root = element("div", "nepal-dp");
  const label = element("label", "nepal-dp__label", root);
  label.htmlFor = `${id}-input`;
  const field = element("div", "nepal-dp__field", root);
  const input = element("input", "nepal-dp__input", field);
  input.id = label.htmlFor;
  input.type = "text";
  input.placeholder = "YYYY-MM-DD";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.dir = "ltr";
  input.setAttribute("aria-describedby", `${id}-format ${id}-error`);
  const trigger = button(field, "nepal-dp__trigger", "Open calendar");
  element("span", "nepal-dp__calendar-icon", trigger).setAttribute("aria-hidden", "true");
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", `${id}-dialog`);

  const format = element("span", "nepal-dp__sr-only", root);
  format.id = `${id}-format`;
  format.textContent = "Enter a date in YYYY-MM-DD format. Press Down Arrow to open the calendar.";
  const error = element("div", "nepal-dp__error", root);
  error.id = `${id}-error`;
  error.setAttribute("aria-live", "polite");

  const dialog = element("div", "nepal-dp__dialog", root);
  dialog.id = `${id}-dialog`;
  dialog.hidden = true;
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("popover", "manual");
  const nativePopover = typeof dialog.showPopover === "function";
  dialog.setAttribute("aria-labelledby", `${id}-title`);
  const title = element("h2", "nepal-dp__sr-only", dialog);
  title.id = `${id}-title`;
  const nav = element("div", "nepal-dp__nav", dialog);
  const prev = button(nav, "nepal-dp__arrow", "Previous month");
  prev.dataset.direction = "prev";
  const month = element("select", "nepal-dp__select", nav);
  month.setAttribute("aria-label", "Month");
  const year = element("select", "nepal-dp__select", nav);
  year.setAttribute("aria-label", "Year");
  const next = button(nav, "nepal-dp__arrow", "Next month");
  next.dataset.direction = "next";

  const monthHeading = element("div", "nepal-dp__sr-only", dialog);
  monthHeading.id = `${id}-month`;
  monthHeading.setAttribute("aria-live", "polite");
  const grid = element("div", "nepal-dp__grid", dialog);
  grid.setAttribute("role", "grid");
  grid.setAttribute("aria-labelledby", monthHeading.id);
  const headers = element("div", "nepal-dp__week nepal-dp__week--head", grid);
  headers.setAttribute("role", "row");
  weekdays.forEach((day, index) => {
    const header = element("div", undefined, headers);
    header.setAttribute("role", "columnheader");
    header.setAttribute("aria-label", day);
    header.textContent = options.locale === "ne" ? nepaliShortDays[index] : day.slice(0, 3);
  });
  const weeks = element("div", undefined, grid);
  weeks.setAttribute("role", "rowgroup");

  const footer = element("div", "nepal-dp__footer", dialog);
  const todayButton = button(footer, "nepal-dp__today");
  todayButton.textContent = "Today";
  const dismiss = button(footer, "nepal-dp__dismiss");
  dismiss.textContent = "Close";
  focusOnClose = trigger;

  function getValue() {
    return selected === null ? null : engine.valueAt(selected, calendar);
  }

  function updateLabel() {
    const calendarName = calendar === "ad" ? "Gregorian (AD)" : "Bikram Sambat (BS)";
    label.textContent = options.label ?? calendarName;
    title.textContent = `${calendarName} calendar`;
    trigger.setAttribute("aria-label", `Open ${calendarName} calendar`);
  }

  function showError(message: string) {
    error.textContent = message;
    input.setCustomValidity(message);
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  function syncInput() {
    input.value = selected === null ? "" : formatISO(engine.dateAt(selected, calendar));
    showError("");
  }

  function fillSelect(select: HTMLSelectElement, first: number, last: number, text: (value: number) => string) {
    const fragment = doc.createDocumentFragment();
    for (let value = first; value <= last; value++) {
      const option = element("option");
      option.value = String(value);
      option.textContent = text(value);
      fragment.append(option);
    }
    select.replaceChildren(fragment);
  }

  function positionDialog() {
    if (!opened) return;
    const anchor = field.getBoundingClientRect();
    const viewportWidth = doc.documentElement.clientWidth;
    const viewportHeight = doc.documentElement.clientHeight;
    const { width, height } = dialog.getBoundingClientRect();
    const start = win?.getComputedStyle(root).direction === "rtl" ? anchor.right - width : anchor.left;
    const left = Math.max(8, Math.min(start, viewportWidth - width - 8));
    const below = anchor.bottom + 8;
    const above = anchor.top - height - 8;
    const top = below + height <= viewportHeight - 8 ? below : above >= 8 ? above : viewportHeight - height - 8;
    dialog.style.setProperty("--dp-placement-left", `${left}px`);
    dialog.style.setProperty("--dp-placement-top", `${Math.max(8, top)}px`);
  }

  function renderCalendar(focusDay = false) {
    const date = engine.dateAt(activeDay, calendar);
    const min = engine.dateAt(bounds.min, calendar);
    const max = engine.dateAt(bounds.max, calendar);
    const currentMonth = monthIndex(date);
    const startMonth = monthIndex(min);
    const endMonth = monthIndex(max);
    const firstEnabled = currentMonth === startMonth ? min.day : 1;
    const lastDay = engine.getMonthLength(calendar, date.year, date.month);
    const lastEnabled = currentMonth === endMonth ? max.day : lastDay;
    const firstDayNumber = activeDay - date.day + 1;
    const offset = weekday(firstDayNumber);

    if (year.options[0]?.value !== String(min.year) || year.options[year.options.length - 1]?.value !== String(max.year)) {
      fillSelect(year, min.year, max.year, String);
    }
    fillSelect(month, date.year === min.year ? min.month : 1, date.year === max.year ? max.month : 12,
      (index) => labels[calendar][index - 1]);
    year.value = String(date.year);
    month.value = String(date.month);
    prev.disabled = currentMonth <= startMonth;
    next.disabled = currentMonth >= endMonth;
    todayButton.disabled = today < bounds.min || today > bounds.max;
    monthHeading.textContent = `${labels[calendar][date.month - 1]} ${date.year}`;

    const fragment = doc.createDocumentFragment();
    let focusTarget: HTMLButtonElement | undefined;
    for (let row = 0; row < 6; row++) {
      const week = element("div", "nepal-dp__week");
      week.setAttribute("role", "row");
      for (let col = 0; col < 7; col++) {
        const day = row * 7 + col - offset + 1;
        const cell = element("div", undefined, week);
        cell.setAttribute("role", "gridcell");
        if (day < 1 || day > lastDay) continue;

        const dayNumber = firstDayNumber + day - 1;
        const chosen = dayNumber === selected;
        const dayButton = button(cell, "nepal-dp__day", `${weekdays[col]}, ${day} ${labels[calendar][date.month - 1]} ${date.year} ${calendar.toUpperCase()}`);
        dayButton.dataset.day = String(dayNumber);
        dayButton.textContent = String(day);
        dayButton.disabled = day < firstEnabled || day > lastEnabled;
        dayButton.tabIndex = dayNumber === activeDay ? 0 : -1;
        cell.setAttribute("aria-selected", String(chosen));
        if (dayButton.disabled) cell.setAttribute("aria-disabled", "true");
        if (dayNumber === today) dayButton.setAttribute("aria-current", "date");
        if (dayNumber === activeDay) focusTarget = dayButton;
      }
      fragment.append(week);
    }

    weeks.replaceChildren(fragment);
    positionDialog();
    if (focusDay && focusTarget) {
      focusTarget.focus({ preventScroll: true });
      const buttonRect = focusTarget.getBoundingClientRect();
      const dialogRect = dialog.getBoundingClientRect();
      if (buttonRect.bottom > dialogRect.bottom) dialog.scrollTop += buttonRect.bottom - dialogRect.bottom + 4;
      if (buttonRect.top < dialogRect.top) dialog.scrollTop -= dialogRect.top - buttonRect.top + 4;
    }
  }

  function setSelection(day: number | null) {
    const changed = selected !== day;
    selected = day;
    if (changed) activeDay = selected ?? clampDay(today, bounds);
    syncInput();
    if (opened && changed) renderCalendar(weeks.contains(doc.activeElement));
    if (changed) options.onChange?.(getValue());
  }

  function openFrom(opener: HTMLElement) {
    if (opened || destroyed || !root.isConnected) return;
    focusOnClose = opener;
    today = localToday();
    activeDay = selected ?? clampDay(today, bounds);
    opened = true;
    dialog.hidden = false;
    if (nativePopover) dialog.showPopover();
    trigger.setAttribute("aria-expanded", "true");
    renderCalendar(true);
  }

  function close(restoreFocus = true) {
    if (!opened) return;
    opened = false;
    trigger.setAttribute("aria-expanded", "false");
    if (nativePopover) dialog.hidePopover();
    dialog.hidden = true;
    if (restoreFocus) focusOnClose.focus({ preventScroll: true });
  }

  function choose(day: number) {
    close();
    setSelection(day);
  }

  function navigateMonth(index: number, focusDay = false) {
    const date = engine.dateAt(activeDay, calendar);
    const min = engine.dateAt(bounds.min, calendar);
    const max = engine.dateAt(bounds.max, calendar);
    const target = Math.max(monthIndex(min), Math.min(monthIndex(max), index));
    const parts = monthParts(target);
    const day = Math.min(date.day, engine.getMonthLength(calendar, parts.year, parts.month));
    activeDay = readPickerDate(engine, calendar, bounds, { ...parts, day }, true);
    renderCalendar(focusDay);
  }

  function commitInput() {
    const result = validateManualInput(engine, calendar, bounds, input.value);
    if (result.error) showError(result.error);
    else setSelection(result.day);
    return !result.error;
  }

  const listener = { signal: events.signal };
  root.addEventListener("change", (event) => event.stopPropagation(), listener);
  trigger.addEventListener("click", () => opened ? close() : openFrom(trigger), listener);
  dismiss.addEventListener("click", () => close(), listener);
  todayButton.addEventListener("click", () => choose(today), listener);
  prev.addEventListener("click", () => {
    navigateMonth(monthIndex(engine.dateAt(activeDay, calendar)) - 1);
    if (prev.disabled) month.focus();
  }, listener);
  next.addEventListener("click", () => {
    navigateMonth(monthIndex(engine.dateAt(activeDay, calendar)) + 1);
    if (next.disabled) month.focus();
  }, listener);
  month.addEventListener("change", () => navigateMonth(Number(year.value) * 12 + Number(month.value) - 1), listener);
  year.addEventListener("change", () => navigateMonth(Number(year.value) * 12 + Number(month.value) - 1), listener);

  input.addEventListener("input", (event) => {
    if ((event as InputEvent).isComposing) return;
    if (input.value.length >= 10 || input.value === "") commitInput();
    else showError("");
  }, listener);
  input.addEventListener("compositionend", () => {
    if (input.value.length >= 10 || input.value === "") commitInput();
  }, listener);
  input.addEventListener("blur", commitInput, listener);
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openFrom(input);
    } else if (event.key === "Enter") {
      event.preventDefault();
      commitInput();
    }
  }, listener);
  weeks.addEventListener("click", (event) => {
    const day = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-day]");
    if (day && !day.disabled) choose(Number(day.dataset.day));
  }, listener);
  weeks.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement;
    if (!target.matches("button[data-day]")) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) choose(Number(target.dataset.day));
      return;
    }
    const step = arrows[event.key];
    if (step !== undefined) {
      event.preventDefault();
      activeDay = clampDay(Number(target.dataset.day) + step, bounds);
      renderCalendar(true);
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      navigateMonth(monthIndex(engine.dateAt(activeDay, calendar)) + (event.key === "PageUp" ? -1 : 1), true);
    }
  }, listener);
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && opened) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }, listener);
  doc.addEventListener("pointerdown", (event) => {
    if (opened && !event.composedPath().includes(root)) close(false);
  }, { ...listener, capture: true });
  doc.addEventListener("focusin", (event) => {
    if (opened && !event.composedPath().includes(root)) close(false);
  }, listener);
  win?.addEventListener("resize", positionDialog, listener);
  win?.addEventListener("scroll", positionDialog, { ...listener, capture: true, passive: true });

  updateLabel();
  syncInput();
  container.append(root);

  return {
    getValue,
    setValue(value) {
      setSelection(value === null ? null : readPickerDate(engine, calendar, bounds, value, true));
    },
    setCalendar(nextCalendar) {
      if (nextCalendar === calendar) return;
      calendar = nextCalendar;
      updateLabel();
      syncInput();
      if (opened) renderCalendar(weeks.contains(doc.activeElement));
      if (selected !== null) options.onChange?.(getValue());
    },
    setMinMax(min, max) {
      bounds = boundsFor(engine, calendar, min, max);
      const day = selected === null ? null : clampDay(selected, bounds);
      if (day === selected && opened) {
        activeDay = clampDay(activeDay, bounds);
        renderCalendar(weeks.contains(doc.activeElement));
      }
      setSelection(day);
    },
    open: () => openFrom(trigger),
    close: () => close(),
    destroy() {
      close(false);
      events.abort();
      root.remove();
      destroyed = true;
    },
  };
}
