import { createDatePicker, defineNepalDatePicker } from "../dist/index.js";

function showEquivalent(element, value) {
  const equivalent = value?.equivalent;
  const label = document.createElement("span");
  label.textContent = equivalent ? `Equivalent date (${equivalent.calendar.toUpperCase()})` : "Equivalent date";
  const date = document.createElement(equivalent?.calendar === "ad" ? "time" : "span");
  if (date.tagName === "TIME") date.dateTime = equivalent.iso;
  date.className = "equivalent-date";
  date.textContent = equivalent?.iso ?? "—";
  element.replaceChildren(label, date);
}

const switchableOutput = document.querySelector("#switchable-output");
const picker = createDatePicker(document.querySelector("#switchable"), {
  calendar: "ad",
  value: "2026-12-07",
  onChange: (value) => showEquivalent(switchableOutput, value),
});
showEquivalent(switchableOutput, picker.getValue());

const calendars = document.querySelectorAll("[data-calendar]");
for (const button of calendars) {
  button.addEventListener("click", () => {
    picker.setCalendar(button.dataset.calendar);
    for (const option of calendars) option.setAttribute("aria-pressed", String(option === button));
  });
}

defineNepalDatePicker();
const nepaliPicker = document.querySelector("#nepali");
const nepaliOutput = document.querySelector("#nepali-output");
showEquivalent(nepaliOutput, nepaliPicker.getValue());
nepaliPicker.addEventListener("change", (event) => showEquivalent(nepaliOutput, event.detail));

const theme = document.querySelector("#theme");
const prefersDark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => document.documentElement.dataset.theme
  ? document.documentElement.dataset.theme === "dark"
  : prefersDark.matches;
const syncTheme = () => theme.setAttribute("aria-pressed", String(isDark()));
theme.addEventListener("click", () => {
  document.documentElement.dataset.theme = isDark() ? "light" : "dark";
  syncTheme();
});
prefersDark.addEventListener("change", syncTheme);
syncTheme();
