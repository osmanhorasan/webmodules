/**
 * @fileoverview Global Styles ile paylaşılan form kontrolleri
 * @module ui/form-controls
 */
import {
  formatCssDimension,
  parseCssDimension,
  readDimensionControlValue,
} from "../../html/css-dimension.helpers";
import type { ThemeTokenCategory } from "../../theme/theme-token.helpers";
import {
  buildThemeTokenOptions,
  isThemeTokenValue,
  refreshTokenPreviews,
  type ThemeTokenOption,
} from "../../theme/theme-token.helpers";
import {
  TOKEN_UNIT_VALUE,
  UnitPickerController,
  type CssUnitPresetId,
} from "../unit-picker/unit-picker.controllers";
import type { Theme } from "../../../modules/theme/index";

export interface FormControlClasses {
  readonly row?: string;
  readonly label?: string;
  readonly input?: string;
  readonly select?: string;
  readonly colorWrap?: string;
  readonly swatch?: string;
  readonly dimension?: string;
  readonly dimensionInput?: string;
  readonly dimensionUnit?: string;
  readonly tokenSelect?: string;
  readonly tokenPreview?: string;
}

export const GS_CONTROL_CLASSES: FormControlClasses = {
  row: "wm-gs-row",
  label: "wm-gs-label",
  input: "wm-gs-input",
  select: "wm-gs-select",
  colorWrap: "wm-gs-color-wrap",
  swatch: "wm-gs-swatch",
  dimension: "wm-prop-dimension wm-gs-dimension",
  dimensionInput: "wm-prop-dimension-input wm-gs-input",
  dimensionUnit: "wm-prop-dimension-unit wm-gs-select wm-gs-dimension-unit",
  tokenSelect: "wm-prop-token-select wm-gs-select",
  tokenPreview: "wm-prop-token-preview",
};

export const PROP_CONTROL_CLASSES: FormControlClasses = {
  row: "wm-prop-field",
  label: "wm-prop-label",
  input: "wm-prop-input",
  select: "wm-prop-select",
  colorWrap: "wm-prop-color-row",
  swatch: "wm-prop-color-picker",
  dimension: "wm-prop-dimension",
  dimensionInput: "wm-prop-dimension-input wm-prop-input",
  dimensionUnit: "wm-prop-dimension-unit wm-prop-select",
  tokenSelect: "wm-prop-token-select wm-prop-select",
  tokenPreview: "wm-prop-token-preview",
};

export interface DimensionControlOptions {
  readonly doc: Document;
  readonly classes?: FormControlClasses;
  readonly preset?: CssUnitPresetId;
  readonly units?: readonly string[];
  readonly keywords?: readonly string[];
  readonly defaultUnit?: string;
  readonly allowUnitless?: boolean;
  readonly placeholder?: string;
  readonly readOnly?: boolean;
  readonly themeTokens?: ThemeTokenCategory;
  readonly getTheme?: () => Theme | null | undefined;
  readonly previewScope?: Element | null;
  readonly onChange?: () => void;
  readonly compact?: boolean;
}

export interface DimensionControlResult {
  readonly root: HTMLElement;
  readonly valueInput: HTMLInputElement;
  readonly unitSelect: HTMLSelectElement;
  readValue(): string;
  writeValue(value: unknown): void;
  refreshTokenPreview(): void;
}

export interface ColorControlOptions {
  readonly doc: Document;
  readonly classes?: FormControlClasses;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly themeTokens?: ThemeTokenCategory;
  readonly getTheme?: () => Theme | null | undefined;
  readonly previewScope?: Element | null;
  readonly onChange?: () => void;
  /** Kenar/köşe grid hücreleri için küçük swatch + kısa hex */
  readonly compact?: boolean;
}

export interface ColorControlResult {
  readonly root: HTMLElement;
  readValue(): string | undefined;
  writeValue(value: unknown): void;
  refreshTokenPreview(): void;
}

function normalizeHexColor(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (isThemeTokenValue(raw)) return raw;
  return raw.startsWith("#") ? raw : `#${raw}`;
}

export function createGsRow(
  doc: Document,
  label: string,
  control: HTMLElement,
  classes: FormControlClasses = GS_CONTROL_CLASSES,
): HTMLElement {
  const row = doc.createElement("div");
  row.className = classes.row ?? "wm-gs-row";

  const labelEl = doc.createElement("span");
  labelEl.className = classes.label ?? "wm-gs-label";
  labelEl.textContent = label;

  row.append(labelEl, control);
  return row;
}

export function mountThemeTokenSelect(
  doc: Document,
  host: HTMLElement,
  options: {
    readonly category: ThemeTokenCategory;
    readonly getTheme?: () => Theme | null | undefined;
    readonly classes: FormControlClasses;
    readonly previewScope?: Element | null;
    readonly onPick: (tokenValue: string) => void;
  },
): { readonly select: HTMLSelectElement; readonly rebuild: () => void } | undefined {
  const select = doc.createElement("select");
  select.className = options.classes.tokenSelect ?? "wm-prop-token-select";
  select.title = "Tema token seç";

  const rebuild = () => {
    const tokens = buildThemeTokenOptions(options.getTheme?.(), options.category);
    const previous = select.value;
    select.replaceChildren();

    const empty = doc.createElement("option");
    empty.value = "";
    empty.textContent = "Tema token…";
    select.appendChild(empty);

    for (const token of tokens) {
      const option = doc.createElement("option");
      option.value = token.value;
      option.textContent = token.label;
      select.appendChild(option);
    }

    if (previous && [...select.options].some((opt) => opt.value === previous)) {
      select.value = previous;
    } else {
      select.value = "";
    }

    select.hidden = tokens.length === 0;
  };

  select.addEventListener("change", () => {
    if (!select.value) return;
    options.onPick(select.value);
    select.value = "";
  });

  host.appendChild(select);
  rebuild();
  refreshTokenPreviews(host, options.previewScope);
  return { select, rebuild };
}

/** @deprecated use mountThemeTokenSelect */
function appendTokenSelect(
  doc: Document,
  host: HTMLElement,
  options: {
    readonly category: ThemeTokenCategory;
    readonly getTheme?: () => Theme | null | undefined;
    readonly classes: FormControlClasses;
    readonly previewScope?: Element | null;
    readonly onPick: (tokenValue: string) => void;
  },
): HTMLSelectElement | undefined {
  return mountThemeTokenSelect(doc, host, options)?.select;
}

export function createDimensionControl(
  options: DimensionControlOptions,
): DimensionControlResult {
  const classes = options.classes ?? GS_CONTROL_CLASSES;
  const doc = options.doc;
  const presetConfig = options.preset
    ? UnitPickerController.toDimensionFieldExtra(options.preset)
    : undefined;
  const units = options.units ?? presetConfig?.dimensionUnits ?? ["px", "%", "rem", "em"];
  const keywords = options.keywords ?? presetConfig?.dimensionKeywords ?? [];
  const defaultUnit =
    options.defaultUnit ?? presetConfig?.dimensionDefaultUnit ?? units[0] ?? "px";
  const allowUnitless = options.allowUnitless ?? presetConfig?.dimensionAllowUnitless ?? false;
  const themeTokens = options.themeTokens ?? presetConfig?.themeTokens;

  const root = doc.createElement("div");
  const rootClasses = [
    classes.dimension ?? "wm-prop-dimension",
    options.compact ? "is-compact" : "is-stacked",
  ];
  root.className = rootClasses.filter(Boolean).join(" ");

  const valueInput = doc.createElement("input");
  valueInput.type = "text";
  valueInput.inputMode = "decimal";
  valueInput.className = classes.dimensionInput ?? "wm-prop-dimension-input";
  valueInput.placeholder = options.placeholder ?? "0";
  valueInput.readOnly = Boolean(options.readOnly);
  valueInput.autocomplete = "off";

  const unitPicker = UnitPickerController.mount({
    doc,
    units,
    keywords,
    allowUnitless,
    defaultUnit,
    className: classes.dimensionUnit ?? "wm-unit-picker wm-prop-dimension-unit",
    readOnly: options.readOnly,
    ariaLabel: "Birim",
    onChange: () => {
      syncInputState();
      options.onChange?.();
    },
  });

  const unitSelect = unitPicker.select;
  root.append(valueInput, unitSelect);

  const syncInputState = () => {
    const unit = unitPicker.getValue();
    const isKeyword = keywords.includes(unit);
    const isToken = unitPicker.isTokenMode();
    valueInput.disabled = Boolean(options.readOnly) || isKeyword;
    valueInput.style.display = isKeyword ? "none" : "";
    if (isKeyword) {
      valueInput.value = "";
    }
    valueInput.placeholder = isToken
      ? "var(--space-md)"
      : (options.placeholder ?? "0");
  };

  const writeValue = (value: unknown) => {
    const parsed = parseCssDimension(String(value ?? ""), {
      keywords,
      allowUnitless,
    });
    if (parsed.isToken) {
      unitPicker.setTokenMode(true);
      valueInput.value = parsed.value;
    } else if (parsed.keyword) {
      unitPicker.setTokenMode(false);
      unitPicker.setValue(parsed.unit);
      valueInput.value = "";
    } else {
      unitPicker.setTokenMode(false);
      unitPicker.setValue(parsed.unit || defaultUnit);
      valueInput.value = parsed.value;
    }
    syncInputState();
  };

  const readValue = () =>
    readDimensionControlValue(valueInput, unitSelect, {
      tokenUnitValue: TOKEN_UNIT_VALUE,
    });

  valueInput.addEventListener("input", () => {
    options.onChange?.();
  });

  let rebuildTokenSelect: (() => void) | undefined;

  if (themeTokens) {
    const tokenMount = mountThemeTokenSelect(doc, root, {
      category: themeTokens,
      getTheme: options.getTheme,
      classes,
      previewScope: options.previewScope,
      onPick: (tokenValue) => {
        unitPicker.setTokenMode(true);
        valueInput.value = tokenValue;
        syncInputState();
        options.onChange?.();
      },
    });
    if (tokenMount) {
      rebuildTokenSelect = tokenMount.rebuild;
      root.classList.add("has-token-select");
    }
  }

  syncInputState();

  return {
    root,
    valueInput,
    unitSelect,
    readValue,
    writeValue,
    refreshTokenPreview() {
      rebuildTokenSelect?.();
      refreshTokenPreviews(root, options.previewScope);
    },
  };
}

export function createColorControl(options: ColorControlOptions): ColorControlResult {
  const classes = options.classes ?? GS_CONTROL_CLASSES;
  const doc = options.doc;
  const compact = Boolean(options.compact);

  const root = doc.createElement("div");
  root.className = classes.colorWrap ?? "wm-prop-color-row";
  if (compact) root.classList.add("is-compact");

  const picker = doc.createElement("input");
  picker.type = "color";
  picker.className = classes.swatch ?? "wm-prop-color-picker";
  picker.disabled = Boolean(options.readOnly);

  const text = doc.createElement("input");
  text.className = `${classes.input ?? "wm-prop-input"} wm-prop-color-text wm-gs-hex`;
  text.placeholder = compact ? "#000" : (options.placeholder ?? "#2563eb");
  text.readOnly = Boolean(options.readOnly);

  picker.addEventListener("input", () => {
    text.value = picker.value;
    options.onChange?.();
  });

  text.addEventListener("input", () => {
    if (/^#[0-9a-fA-F]{6}$/i.test(text.value)) {
      picker.value = text.value;
    }
    options.onChange?.();
  });

  root.append(picker, text);

  let rebuildTokenSelect: (() => void) | undefined;

  if (options.themeTokens === "colors" && !compact) {
    const tokenMount = mountThemeTokenSelect(doc, root, {
      category: "colors",
      getTheme: options.getTheme,
      classes,
      previewScope: options.previewScope,
      onPick: (tokenValue) => {
        text.value = tokenValue;
        options.onChange?.();
      },
    });
    rebuildTokenSelect = tokenMount?.rebuild;
    if (tokenMount) {
      root.classList.add("has-token-select");
    }
  }

  const writeValue = (value: unknown) => {
    const normalized = normalizeHexColor(value);
    text.value = normalized;
    if (normalized && /^#[0-9a-fA-F]{6}$/i.test(normalized)) {
      picker.value = normalized;
    } else if (!normalized) {
      picker.value = "#000000";
    }
  };

  const readValue = (): string | undefined => {
    const raw = text.value.trim();
    return raw === "" ? undefined : raw;
  };

  return {
    root,
    readValue,
    writeValue,
    refreshTokenPreview() {
      rebuildTokenSelect?.();
      refreshTokenPreviews(root, options.previewScope);
    },
  };
}

export function createThemeDimensionControlForPath(
  doc: Document,
  path: string,
  options?: {
    readonly readOnly?: boolean;
    readonly onChange?: () => void;
    readonly getTheme?: () => Theme | null | undefined;
    readonly previewScope?: Element | null;
  },
): DimensionControlResult {
  const preset = UnitPickerController.presetForThemePath(path);

  return createDimensionControl({
    doc,
    classes: GS_CONTROL_CLASSES,
    preset,
    readOnly: options?.readOnly,
    onChange: options?.onChange,
    getTheme: options?.getTheme,
    previewScope: options?.previewScope,
    placeholder: preset === "lineHeight" ? "1.5" : "0",
  });
}

export type { ThemeTokenOption };
