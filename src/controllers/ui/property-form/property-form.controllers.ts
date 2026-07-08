/**
 * @fileoverview Ortak özellik formu UI
 * @module ui/property-form
 */
import type { ModalFieldType } from "../../../modules/ui/modal/modal.types";
import { ensureWebmodulesStyles } from "../../../styles/inject-styles";
import {
  bindCreatableSelectEvents,
  createCreatableSelectControl,
  readCreatableSelectValue,
  writeCreatableSelectValue,
} from "../creatable-select.helpers";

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
  readonly emptyOptionLabel?: string;
  readonly createOptionLabel?: string;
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
  if (field.type === "creatable-select") {
    const value = readCreatableSelectValue(control);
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
  if (field.type === "creatable-select") {
    writeCreatableSelectValue(
      control,
      value,
      (field.options ?? []).map((option) => option.value),
    );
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

  if (field.type === "creatable-select") {
    return createCreatableSelectControl(
      doc,
      {
        emptyOptionLabel: field.emptyOptionLabel,
        createOptionLabel: field.createOptionLabel,
        placeholder: field.placeholder,
        options: field.options,
      },
      {
        wrap: "wm-prop-creatable-select",
        select: "wm-prop-select",
        input: "wm-prop-input wm-prop-creatable-select-custom",
      },
    );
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
    ensureWebmodulesStyles(doc);

    const root = doc.createElement("div");
    root.className = PROPERTY_FORM_CLASS;
    options.container.appendChild(root);

    const controls = new Map<string, HTMLElement>();
    let activeFields: readonly PropertyField[] = [];
    let suppressChange = false;

    const emitChange = (path: string, control: HTMLElement) => {
      if (suppressChange) return;
      const field = activeFields.find((item) => item.path === path);
      if (!field) return;
      options.onChange(path, readControlValue(field, control));
    };

    const commitChange = (path: string, control: HTMLElement) => {
      if (suppressChange) return;
      emitChange(path, control);
    };

    const bindCommitOnBlurAndEnter = (path: string, control: HTMLElement) => {
      control.addEventListener("blur", () => {
        commitChange(path, control);
      });
      control.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commitChange(path, control);
          (control as HTMLElement).blur();
        }
      });
    };

    const bindImmediateChange = (path: string, control: HTMLElement) => {
      control.addEventListener("change", () => {
        commitChange(path, control);
      });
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
          if (field.type === "boolean" || field.type === "select") {
            bindImmediateChange(field.path, control);
          } else if (field.type === "creatable-select") {
            bindCreatableSelectEvents(control, () => {
              commitChange(field.path, control);
            });
          } else if (field.type === "color") {
            const text = getColorTextInput(control);
            const picker = control.querySelector(".wm-prop-color-picker") as HTMLInputElement;
            bindCommitOnBlurAndEnter(field.path, text);
            picker?.addEventListener("input", () => {
              text.value = picker.value;
              commitChange(field.path, control);
            });
          } else if (field.type === "asset") {
            bindCommitOnBlurAndEnter(field.path, getAssetTextInput(control));
          } else {
            bindCommitOnBlurAndEnter(field.path, control);
          }
        }

        section.appendChild(wrapper);
      }
    };

    const setValues = (fields: readonly PropertyField[], values: Record<string, unknown>) => {
      suppressChange = true;
      const active = doc.activeElement;
      for (const field of fields) {
        const control = controls.get(field.path);
        if (!control) continue;
        if (active instanceof Node && control.contains(active)) continue;
        writeControlValue(field, control, values[field.path]);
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
        root.remove();
      },
    };
  }
}
