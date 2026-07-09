/**
 * @fileoverview Ortak özellik formu UI
 * @module ui/property-form
 */
import type { ModalFieldType } from "../../../modules/ui/modal/modal.types";
import type { Theme } from "../../../modules/theme/index";
import type { ThemeTokenCategory } from "../../theme/theme-token.helpers";
import { ensureWebmodulesStyles } from "../../../styles/inject-styles";
import {
  bindCreatableSelectEvents,
  createCreatableSelectControl,
  readCreatableSelectValue,
  writeCreatableSelectValue,
} from "../creatable-select.helpers";
import {
  createColorControl,
  createDimensionControl,
  createGsRow,
  GS_CONTROL_CLASSES,
  PROP_CONTROL_CLASSES,
  type FormControlClasses,
} from "../form-controls/form-controls.helpers";

export const PROPERTY_FORM_CLASS = "wm-property-form" as const;
export const PROPERTY_FORM_STYLES_ID = "wm-property-form-styles" as const;

export type PropertyFieldType = ModalFieldType | "color" | "dimension";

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
  readonly dimensionUnits?: readonly string[];
  readonly dimensionKeywords?: readonly string[];
  readonly dimensionDefaultUnit?: string;
  readonly dimensionAllowUnitless?: boolean;
  readonly themeTokens?: ThemeTokenCategory;
}

export type PropertyFormVariant = "default" | "global-styles";

export interface PropertyFormMountOptions {
  readonly container: HTMLElement;
  readonly fields: readonly PropertyField[];
  readonly values: Record<string, unknown>;
  readonly onChange: (path: string, value: unknown) => void;
  readonly onAssetPick?: (path: string) => void;
  readonly debounceMs?: number;
  readonly variant?: PropertyFormVariant;
  readonly getTheme?: () => Theme | null | undefined;
  readonly previewScope?: Element | null;
}

export interface PropertyFormMountResult {
  readonly root: HTMLElement;
  update(fields: readonly PropertyField[], values: Record<string, unknown>): void;
  refreshThemePreviews(): void;
  destroy(): void;
}

interface DimensionControlHandle {
  readValue(): string;
  writeValue(value: unknown): void;
  refreshTokenPreview(): void;
}

interface ColorControlHandle {
  readValue(): string | undefined;
  writeValue(value: unknown): void;
  refreshTokenPreview(): void;
}

function getColorTextInput(control: HTMLElement): HTMLInputElement {
  return control.querySelector(".wm-prop-color-text, .wm-gs-hex") as HTMLInputElement;
}

function getAssetTextInput(control: HTMLElement): HTMLInputElement {
  return control.querySelector(".wm-prop-asset-input") as HTMLInputElement;
}

function getDimensionHandle(control: HTMLElement): DimensionControlHandle | undefined {
  return (control as HTMLElement & { __wmDimension?: DimensionControlHandle }).__wmDimension;
}

function getColorHandle(control: HTMLElement): ColorControlHandle | undefined {
  return (control as HTMLElement & { __wmColor?: ColorControlHandle }).__wmColor;
}

function readControlValue(field: PropertyField, control: HTMLElement): unknown {
  if (field.type === "dimension") {
    const handle = getDimensionHandle(control);
    const raw = handle?.readValue() ?? "";
    return raw === "" ? undefined : raw;
  }
  if (field.type === "asset") {
    const raw = getAssetTextInput(control).value;
    return raw === "" ? undefined : raw;
  }
  if (field.type === "color") {
    const handle = getColorHandle(control);
    if (handle) return handle.readValue();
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

function writeControlValue(
  field: PropertyField,
  control: HTMLElement,
  value: unknown,
): void {
  if (field.type === "dimension") {
    getDimensionHandle(control)?.writeValue(value);
    return;
  }
  if (field.type === "asset") {
    getAssetTextInput(control).value = String(value ?? "");
    return;
  }
  if (field.type === "color") {
    const handle = getColorHandle(control);
    if (handle) {
      handle.writeValue(value);
      return;
    }
    const text = getColorTextInput(control);
    const picker = control.querySelector(".wm-prop-color-picker, .wm-gs-swatch") as HTMLInputElement;
    const normalized = value ? String(value) : "";
    text.value = normalized;
    if (picker && normalized && /^#[0-9a-fA-F]{6}$/i.test(normalized)) {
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
  options: PropertyFormMountOptions,
  classes: FormControlClasses,
  commit: (path: string, control: HTMLElement) => void,
): HTMLElement {
  if (field.type === "boolean") {
    const checkbox = doc.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = classes.input ?? "wm-prop-input";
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
    select.className = classes.select ?? "wm-prop-select";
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
        select: classes.select ?? "wm-prop-select",
        input: `${classes.input ?? "wm-prop-input"} wm-prop-creatable-select-custom`,
      },
    );
  }

  if (field.type === "asset") {
    const row = doc.createElement("div");
    row.className = "wm-prop-asset-row";

    const input = doc.createElement("input");
    input.className = `${classes.input ?? "wm-prop-input"} wm-prop-asset-input`;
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
      options.onAssetPick?.(field.path);
    });

    row.append(input, pickBtn);
    return row;
  }

  if (field.type === "color") {
    const colorControl = createColorControl({
      doc,
      classes,
      readOnly: field.readOnly,
      placeholder: field.placeholder,
      themeTokens: field.themeTokens ?? "colors",
      getTheme: options.getTheme,
      previewScope: options.previewScope,
      onChange: () => commit(field.path, colorControl.root),
    });
    (colorControl.root as HTMLElement & { __wmColor?: ColorControlHandle }).__wmColor =
      colorControl;
    return colorControl.root;
  }

  if (field.type === "dimension") {
    const dimensionControl = createDimensionControl({
      doc,
      classes,
      units: field.dimensionUnits,
      keywords: field.dimensionKeywords,
      defaultUnit: field.dimensionDefaultUnit,
      allowUnitless: field.dimensionAllowUnitless,
      placeholder: field.placeholder,
      readOnly: field.readOnly,
      themeTokens: field.themeTokens,
      getTheme: options.getTheme,
      previewScope: options.previewScope,
      onChange: () => commit(field.path, dimensionControl.root),
    });
    (dimensionControl.root as HTMLElement & { __wmDimension?: DimensionControlHandle }).__wmDimension =
      dimensionControl;
    return dimensionControl.root;
  }

  const input = doc.createElement("input");
  input.className = classes.input ?? "wm-prop-input";
  input.type = field.type === "number" ? "number" : "text";
  input.placeholder = field.placeholder ?? "";
  input.readOnly = Boolean(field.readOnly);
  return input;
}

export namespace PropertyFormController {
  export function mount(options: PropertyFormMountOptions): PropertyFormMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const variant = options.variant ?? "default";
    const classes = variant === "global-styles" ? GS_CONTROL_CLASSES : PROP_CONTROL_CLASSES;
    const useGlobalRows = variant === "global-styles";

    const root = doc.createElement("div");
    root.className =
      variant === "global-styles"
        ? `${PROPERTY_FORM_CLASS} is-global-styles`
        : PROPERTY_FORM_CLASS;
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

    const bindFieldEvents = (field: PropertyField, control: HTMLElement) => {
      if (field.readOnly) return;

      if (field.type === "dimension") {
        bindCommitOnBlurAndEnter(field.path, control);
        control.querySelector(".wm-prop-dimension-input, .wm-gs-input")?.addEventListener(
          "blur",
          () => commitChange(field.path, control),
        );
        control.querySelector(".wm-prop-dimension-unit, .wm-gs-dimension-unit")?.addEventListener(
          "change",
          () => commitChange(field.path, control),
        );
        return;
      }

      if (field.type === "boolean" || field.type === "select") {
        bindImmediateChange(field.path, control);
      } else if (field.type === "creatable-select") {
        bindCreatableSelectEvents(control, () => {
          commitChange(field.path, control);
        });
      } else if (field.type === "color") {
        const text = getColorTextInput(control);
        const picker = control.querySelector(
          ".wm-prop-color-picker, .wm-gs-swatch",
        ) as HTMLInputElement;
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
          section.className = useGlobalRows ? "wm-gs-section-body" : "wm-prop-section";

          if (!useGlobalRows) {
            const title = doc.createElement("h3");
            title.className = "wm-prop-section-title";
            title.textContent = field.section;
            section.appendChild(title);
          }

          sections.set(field.section, section);
          root.appendChild(section);
        }

        const control = createControl(doc, field, options, classes, commitChange);
        writeControlValue(field, control, values[field.path]);
        controls.set(field.path, control);

        if (field.type === "boolean") {
          const wrapper = doc.createElement("div");
          wrapper.className = useGlobalRows ? "wm-gs-row" : "wm-prop-field";
          const row = doc.createElement("label");
          row.className = "wm-prop-checkbox-row";
          row.append(control, doc.createTextNode(field.label));
          wrapper.appendChild(row);
          section.appendChild(wrapper);
        } else if (useGlobalRows) {
          section.appendChild(createGsRow(doc, field.label, control, classes));
        } else {
          const wrapper = doc.createElement("div");
          wrapper.className = "wm-prop-field";
          const label = doc.createElement("label");
          label.className = "wm-prop-label";
          label.textContent = field.label;
          wrapper.append(label, control);
          section.appendChild(wrapper);
        }

        bindFieldEvents(field, control);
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

    const refreshThemePreviews = () => {
      for (const control of controls.values()) {
        getDimensionHandle(control)?.refreshTokenPreview();
        getColorHandle(control)?.refreshTokenPreview();
      }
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
        refreshThemePreviews();
      },
      refreshThemePreviews,
      destroy() {
        root.remove();
      },
    };
  }
}
