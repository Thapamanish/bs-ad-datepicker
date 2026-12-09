import { createDatePicker } from "./picker.js";
import type { Calendar, DatePickerValue } from "./calendar.js";
import type { DatePicker } from "./picker.js";

export interface NepalDatePickerElement extends HTMLElement {
  calendar: Calendar;
  value: string;
  getValue(): DatePickerValue | null;
}

declare global {
  interface HTMLElementTagNameMap {
    "nepal-date-picker": NepalDatePickerElement;
  }
}

export function defineNepalDatePicker(): void {
  if (typeof customElements === "undefined" || customElements.get("nepal-date-picker")) return;

  class NepalDatePicker extends HTMLElement implements NepalDatePickerElement {
    static observedAttributes = ["calendar", "value"];
    #picker?: DatePicker;
    #reflecting = false;

    get calendar(): Calendar {
      return this.getAttribute("calendar") === "bs" ? "bs" : "ad";
    }

    set calendar(value: Calendar) {
      this.setAttribute("calendar", value);
    }

    get value(): string {
      return this.getAttribute("value") ?? "";
    }

    set value(value: string) {
      this.setAttribute("value", value);
    }

    getValue() {
      return this.#picker?.getValue() ?? null;
    }

    #reflectValue(value: DatePickerValue | null) {
      this.#reflecting = true;
      if (value) this.setAttribute("value", value.iso);
      else this.removeAttribute("value");
      this.#reflecting = false;
    }

    connectedCallback() {
      const options = {
        calendar: this.calendar,
        locale: this.getAttribute("locale") === "ne" ? "ne" as const : "en" as const,
        label: this.getAttribute("label") ?? undefined,
        onChange: (value: DatePickerValue | null) => {
          this.#reflectValue(value);
          this.dispatchEvent(new CustomEvent("change", { bubbles: true, composed: true, detail: value }));
        },
      };
      try {
        this.#picker = createDatePicker(this, { ...options, value: this.value || null });
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        this.#picker = createDatePicker(this, options);
      }
      this.#reflectValue(this.getValue());
    }

    disconnectedCallback() {
      this.#picker?.destroy();
      this.#picker = undefined;
    }

    attributeChangedCallback(name: string, _old: string | null, value: string | null) {
      if (!this.#picker || this.#reflecting) return;
      if (name === "calendar") {
        this.#picker.setCalendar(this.calendar);
      } else {
        try {
          this.#picker.setValue(value || null);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
        }
        this.#reflectValue(this.getValue());
      }
    }
  }

  customElements.define("nepal-date-picker", NepalDatePicker);
}
