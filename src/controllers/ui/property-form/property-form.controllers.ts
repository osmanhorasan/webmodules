/**
 * @fileoverview Ortak özellik formu UI
 * @module ui/property-form
 */
import type { ModalFieldType } from "../../../modules/ui/modal/modal.types";

export const PROPERTY_FORM_CLASS = "wm-property-form" as const;
export const PROPERTY_FORM_STYLES_ID = "wm-property-form-styles" as const;

export type PropertyFieldType = ModalFieldType | "color";

export interface PropertyFieldOption {
  readonly label: string;
  readonly value: string;
}

export interface PropertyField {
  readonly path: string;
  readonly label: string;
  readonly type: PropertyFieldType;
  readonly section: string;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly options?: readonly PropertyFieldOption[];
}

export interface PropertyFormMountOptions {
  readonly container: HTMLElement;
  readonly fields: readonly PropertyField[];
  readonly values: Record<string, unknown>;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onAssetPick?: (path: string) => void;
  readonly debounceMs?: number;
}

export interface PropertyFormMountResult {
  readonly root: HTMLElement;
  update(fields: readonly PropertyField[], values: Record<string, unknown>): void;
  destroy(): void;
}

const PROPERTY_FORM_CSS = `
.${PROPERTY_FORM_CLASS} {
  display: flex;
  flex-direction: column;
  gap: var(--wm-gap-md, 16px);
  padding: var(--wm-gap-md, 16px);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size);
  line-height: var(--wm-line-height);
  box-sizing: border-box;
}
.wm-prop-section {
  display: flex;
  flex-direction: column;
  gap: var(--wm-gap-sm, 10px);
}
.wm-prop-section-title {
  margin: 0;
  font-family: var(--wm-font-heading);
  font-size: var(--wm-font-size-sm);
  font-weight: var(--wm-font-weight-bold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--wm-color-text-muted);
  border-bottom: 1px solid var(--wm-color-border);
  padding-bottom: var(--wm-gap-sm, 8px);
}
.wm-prop-field {
  display: flex;
  flex-direction: column;
  gap: var(--wm-gap-xs, 6px);
}
.wm-prop-label {
  font-size: var(--wm-font-size-sm, 12px);
  font-weight: var(--wm-font-weight-bold);
  color: var(--wm-color-text-muted);
  line-height: 1.3;
}
.wm-prop-input,
.wm-prop-textarea,
.wm-prop-select {
  width: 100%;
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-sm, 4px);
  padding: var(--wm-gap-sm, 8px) var(--wm-gap-sm, 10px);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  color: var(--wm-color-text);
  background: var(--wm-color-bg);
  box-sizing: border-box;
  transition: border-color var(--wm-motion-fast, 120ms ease), box-shadow var(--wm-motion-fast, 120ms ease);
}
.wm-prop-input:focus,
.wm-prop-textarea:focus,
.wm-prop-select:focus {
  outline: none;
  border-color: var(--wm-color-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--wm-color-primary) 18%, transparent);
}
.wm-prop-input[readonly],
.wm-prop-textarea[readonly] {
  background: var(--wm-color-surface);
  color: var(--wm-color-text-muted);
}
.wm-prop-textarea {
  min-height: 4rem;
  resize: vertical;
}
.wm-prop-checkbox-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  color: var(--wm-color-text);
}
.wm-prop-checkbox-row input {
  width: 0.9375rem;
  height: 0.9375rem;
}
.wm-prop-color-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.wm-prop-color-picker {
  width: 2.25rem;
  height: 2rem;
  padding: 0;
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-sm);
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
}
.wm-prop-color-text {
  flex: 1;
  min-width: 0;
}
.wm-prop-asset-row {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}
.wm-prop-asset-input {
  flex: 1;
  min-width: 0;
}
.wm-prop-asset-btn {
  flex-shrink: 0;
  border: 1px solid var(--wm-color-border);
  border-radius: var(--wm-radius-sm);
  padding: var(--wm-gap-xs) var(--wm-gap-sm);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: var(--wm-line-height);
  font-weight: 600;
  color: var(--wm-color-primary);
  background: color-mix(in srgb, var(--wm-color-primary) 8%, var(--wm-color-bg));
  cursor: pointer;
}
.wm-prop-asset-btn:hover {
  background: color-mix(in srgb, var(--wm-color-primary) 14%, var(--wm-color-bg));
}
`;

function ensureStyles(doc: Document): void {
  let style = doc.getElementById(PROPERTY_FORM_STYLES_ID) as HTMLStyleElement | null;
  if (!style) {
    style = doc.createElement("style");
    style.id = PROPERTY_FORM_STYLES_ID;
    doc.head.appendChild(style);
  }
  style.textContent = PROPERTY_FORM_CSS;
}

function getColorTextInput(control: HTMLElement): HTMLInputElement {
  return control.querySelector(".wm-prop-color-text") as HTMLInputElement;
}

function getAssetTextInput(control: HTMLElement): HTMLInputElement {
  return control.querySelector(".wm-prop-asset-input") as HTMLInputElement;
}

function readControlValue(field: PropertyField, control: HTMLElement): unknown {
  if (field.type === "asset") {
    const raw = getAssetTextInput(control).value;
    return raw === "" ? undefined : raw;
  }
  if (field.type === "color") {
    const raw = getColorTextInput(control).value;
    return raw === "" ? undefined : raw;
  }
  if (field.type === "boolean") {
    return (control as HTMLInputElement).checked;
  }
  if (field.type === "number") {
    const raw = (control as HTMLInputElement).value;
    return raw === "" ? undefined : Number(raw);
  }
  if (field.type === "select") {
    const value = (control as HTMLSelectElement).value;
    return value === "" ? undefined : value;
  }
  const raw = (control as HTMLInputElement | HTMLTextAreaElement).value;
  return raw === "" ? undefined : raw;
}

function normalizeHexColor(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "#000000";
  return raw.startsWith("#") ? raw : `#${raw}`;
}

function writeControlValue(
  field: PropertyField,
  control: HTMLElement,
  value: unknown,
): void {
  if (field.type === "asset") {
    getAssetTextInput(control).value = String(value ?? "");
    return;
  }
  if (field.type === "color") {
    const text = getColorTextInput(control);
    const picker = control.querySelector(".wm-prop-color-picker") as HTMLInputElement;
    const normalized = value ? normalizeHexColor(value) : "";
    text.value = normalized;
    if (picker && normalized) {
      picker.value = normalized;
    }
    return;
  }
  if (field.type === "boolean") {
    (control as HTMLInputElement).checked = Boolean(value);
    return;
  }
  if (field.type === "number") {
    (control as HTMLInputElement).value =
      value === undefined || value === null ? "" : String(value);
    return;
  }
  if (field.type === "select") {
    (control as HTMLSelectElement).value = String(value ?? "");
    return;
  }
  (control as HTMLInputElement | HTMLTextAreaElement).value = String(value ?? "");
}

function createControl(
  doc: Document,
  field: PropertyField,
  onAssetPick?: (path: string) => void,
): HTMLElement {
  if (field.type === "boolean") {
    const checkbox = doc.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "wm-prop-input";
    checkbox.disabled = Boolean(field.readOnly);
    return checkbox;
  }

  if (field.type === "textarea") {
    const textarea = doc.createElement("textarea");
    textarea.className = "wm-prop-textarea";
    textarea.placeholder = field.placeholder ?? "";
    textarea.readOnly = Boolean(field.readOnly);
    return textarea;
  }

  if (field.type === "select") {
    const select = doc.createElement("select");
    select.className = "wm-prop-select";
    select.disabled = Boolean(field.readOnly);
    for (const option of field.options ?? []) {
      const opt = doc.createElement("option");
      opt.value = option.value;
      opt.textContent = option.label;
      select.appendChild(opt);
    }
    return select;
  }

  if (field.type === "asset") {
    const row = doc.createElement("div");
    row.className = "wm-prop-asset-row";

    const input = doc.createElement("input");
    input.className = "wm-prop-input wm-prop-asset-input";
    input.type = "text";
    input.placeholder = field.placeholder ?? "";
    input.readOnly = Boolean(field.readOnly);

    const pickBtn = doc.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "wm-prop-asset-btn";
    pickBtn.textContent = "Seç";
    pickBtn.title = "Medya kütüphanesinden seç";
    pickBtn.disabled = Boolean(field.readOnly);
    pickBtn.addEventListener("click", () => {
      onAssetPick?.(field.path);
    });

    row.append(input, pickBtn);
    return row;
  }

  if (field.type === "color") {
    const row = doc.createElement("div");
    row.className = "wm-prop-color-row";

    const picker = doc.createElement("input");
    picker.type = "color";
    picker.className = "wm-prop-color-picker";
    picker.disabled = Boolean(field.readOnly);

    const text = doc.createElement("input");
    text.className = "wm-prop-input wm-prop-color-text";
    text.placeholder = "#2563eb";
    text.readOnly = Boolean(field.readOnly);

    picker.addEventListener("input", () => {
      text.value = picker.value;
    });

    text.addEventListener("input", () => {
      if (/^#[0-9a-fA-F]{6}$/.test(text.value)) {
        picker.value = text.value;
      }
    });

    row.append(picker, text);
    return row;
  }

  const input = doc.createElement("input");
  input.className = "wm-prop-input";
  input.type = field.type === "number" ? "number" : "text";
  input.placeholder = field.placeholder ?? "";
  input.readOnly = Boolean(field.readOnly);
  return input;
}

export namespace PropertyFormController {
  export function mount(options: PropertyFormMountOptions): PropertyFormMountResult {
    const doc = options.container.ownerDocument;
    ensureStyles(doc);

    const root = doc.createElement("div");
    root.className = PROPERTY_FORM_CLASS;
    options.container.appendChild(root);

    const controls = new Map<string, HTMLElement>();
    let activeFields: readonly PropertyField[] = [];
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    let suppressChange = false;
    const debounceMs = options.debounceMs ?? 350;

    const scheduleChange = (path: string, control: HTMLElement) => {
      if (suppressChange) return;

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const field = activeFields.find((item) => item.path === path);
        if (!field) return;
        options.onChange(path, readControlValue(field, control));
      }, debounceMs);
    };

    const render = (
      fields: readonly PropertyField[],
      values: Record<string, unknown>,
    ) => {
      activeFields = fields;
      controls.clear();
      root.replaceChildren();

      const sections = new Map<string, HTMLElement>();

      for (const field of fields) {
        let section = sections.get(field.section);
        if (!section) {
          section = doc.createElement("section");
          section.className = "wm-prop-section";

          const title = doc.createElement("h3");
          title.className = "wm-prop-section-title";
          title.textContent = field.section;
          section.appendChild(title);

          sections.set(field.section, section);
          root.appendChild(section);
        }

        const wrapper = doc.createElement("div");
        wrapper.className = "wm-prop-field";

        if (field.type !== "boolean") {
          const label = doc.createElement("label");
          label.className = "wm-prop-label";
          label.textContent = field.label;
          wrapper.appendChild(label);
        }

        const control = createControl(doc, field, options.onAssetPick);
        writeControlValue(field, control, values[field.path]);
        controls.set(field.path, control);

        if (field.type === "boolean") {
          const row = doc.createElement("label");
          row.className = "wm-prop-checkbox-row";
          row.append(control, doc.createTextNode(field.label));
          wrapper.appendChild(row);
        } else {
          wrapper.appendChild(control);
        }

        if (!field.readOnly) {
          const eventName =
            field.type === "boolean" || field.type === "select"
              ? "change"
              : "input";

          if (field.type === "color" || field.type === "asset") {
            control.addEventListener("input", () => {
              scheduleChange(field.path, control);
            });
            control.addEventListener("change", () => {
              scheduleChange(field.path, control);
            });
          } else {
            control.addEventListener(eventName, () => {
              scheduleChange(field.path, control);
            });
          }
        }

        section.appendChild(wrapper);
      }
    };

    const setValues = (fields: readonly PropertyField[], values: Record<string, unknown>) => {
      suppressChange = true;
      for (const field of fields) {
        const control = controls.get(field.path);
        if (control) {
          writeControlValue(field, control, values[field.path]);
        }
      }
      suppressChange = false;
    };

    render(options.fields, options.values);

    return {
      root,
      update(fields, values) {
        if (
          fields.length !== activeFields.length ||
          fields.some((field, index) => field.path !== activeFields[index]?.path)
        ) {
          render(fields, values);
          return;
        }
        setValues(fields, values);
      },
      destroy() {
        clearTimeout(debounceTimer);
        root.remove();
      },
    };
  }
}
