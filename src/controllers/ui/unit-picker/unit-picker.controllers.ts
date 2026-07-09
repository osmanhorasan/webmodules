/**
 * @fileoverview Paylaşılan CSS birim seçici bileşeni
 * @module ui/unit-picker
 */
import type { ThemeTokenCategory } from "../../theme/theme-token.helpers";

export const TOKEN_UNIT_VALUE = "__token__" as const;

export type CssUnitPresetId =
  | "size"
  | "spacing"
  | "typography"
  | "radius"
  | "border"
  | "motion"
  | "lineHeight";

export interface CssUnitPreset {
  readonly units: readonly string[];
  readonly keywords?: readonly string[];
  readonly defaultUnit: string;
  readonly allowUnitless?: boolean;
  readonly themeTokens?: ThemeTokenCategory;
}

export const CSS_UNIT_PRESETS: Readonly<Record<CssUnitPresetId, CssUnitPreset>> = {
  size: {
    units: ["px", "%", "rem", "em", "vh", "vw"],
    keywords: ["auto", "none", "fit-content"],
    defaultUnit: "px",
  },
  spacing: {
    units: ["px", "rem", "em", "%"],
    defaultUnit: "px",
    themeTokens: "spacing",
  },
  typography: {
    units: ["rem", "px", "em"],
    defaultUnit: "rem",
    themeTokens: "typography",
  },
  radius: {
    units: ["px", "rem", "em", "%"],
    defaultUnit: "px",
    themeTokens: "radius",
  },
  border: {
    units: ["px", "rem", "em"],
    defaultUnit: "px",
  },
  motion: {
    units: ["ms", "s"],
    defaultUnit: "ms",
  },
  lineHeight: {
    units: ["em", "px", "rem"],
    defaultUnit: "",
    allowUnitless: true,
  },
};

export interface UnitPickerMountOptions {
  readonly doc: Document;
  readonly preset?: CssUnitPresetId;
  readonly units?: readonly string[];
  readonly keywords?: readonly string[];
  readonly allowUnitless?: boolean;
  readonly defaultUnit?: string;
  readonly className?: string;
  readonly readOnly?: boolean;
  readonly ariaLabel?: string;
  readonly onChange?: (unit: string) => void;
}

export interface UnitPickerMountResult {
  readonly select: HTMLSelectElement;
  getValue(): string;
  setValue(unit: string): void;
  isTokenMode(): boolean;
  setTokenMode(active: boolean): void;
  resetToDefault(): void;
}

function resolveConfig(options: UnitPickerMountOptions): {
  readonly units: readonly string[];
  readonly keywords: readonly string[];
  readonly allowUnitless: boolean;
  readonly defaultUnit: string;
} {
  const preset = options.preset ? CSS_UNIT_PRESETS[options.preset] : undefined;
  return {
    units: options.units ?? preset?.units ?? ["px", "%", "rem", "em"],
    keywords: options.keywords ?? preset?.keywords ?? [],
    allowUnitless: options.allowUnitless ?? preset?.allowUnitless ?? false,
    defaultUnit: options.defaultUnit ?? preset?.defaultUnit ?? "px",
  };
}

export namespace UnitPickerController {
  export function mount(options: UnitPickerMountOptions): UnitPickerMountResult {
    const config = resolveConfig(options);
    const select = options.doc.createElement("select");
    select.className = options.className ?? "wm-unit-picker";
    select.disabled = Boolean(options.readOnly);
    if (options.ariaLabel) {
      select.setAttribute("aria-label", options.ariaLabel);
    }

    let tokenMode = false;

    const addOption = (value: string, label: string, hidden = false) => {
      const option = options.doc.createElement("option");
      option.value = value;
      option.textContent = label;
      if (hidden) option.hidden = true;
      select.appendChild(option);
    };

    const rebuildOptions = () => {
      select.replaceChildren();
      if (tokenMode) {
        addOption(TOKEN_UNIT_VALUE, "var");
        select.value = TOKEN_UNIT_VALUE;
        return;
      }

      if (config.allowUnitless) {
        addOption("", "—");
      }
      for (const keyword of config.keywords) {
        addOption(keyword, keyword);
      }
      for (const unit of config.units) {
        addOption(unit, unit);
      }
    };

    rebuildOptions();

    select.addEventListener("change", () => {
      options.onChange?.(select.value);
    });

    return {
      select,
      getValue() {
        return tokenMode ? TOKEN_UNIT_VALUE : select.value;
      },
      setValue(unit: string) {
        if (unit === TOKEN_UNIT_VALUE) {
          tokenMode = true;
          rebuildOptions();
          return;
        }
        tokenMode = false;
        rebuildOptions();
        if (config.keywords.includes(unit) || config.units.includes(unit) || (config.allowUnitless && unit === "")) {
          select.value = unit;
          return;
        }
        select.value = unit || config.defaultUnit;
      },
      isTokenMode() {
        return tokenMode;
      },
      setTokenMode(active: boolean) {
        tokenMode = active;
        rebuildOptions();
      },
      resetToDefault() {
        tokenMode = false;
        rebuildOptions();
        select.value = config.defaultUnit;
      },
    };
  }

  export function presetForThemePath(path: string): CssUnitPresetId {
    if (path.includes("motion.")) return "motion";
    if (path.includes("lineHeight")) return "lineHeight";
    if (path.includes("spacing.")) return "spacing";
    if (path.includes("radius.")) return "radius";
    if (path.includes("fontSize")) return "typography";
    return "border";
  }

  export function toDimensionFieldExtra(
    presetId: CssUnitPresetId,
  ): {
    readonly type: "dimension";
    readonly dimensionUnits: readonly string[];
    readonly dimensionKeywords?: readonly string[];
    readonly dimensionDefaultUnit: string;
    readonly dimensionAllowUnitless?: boolean;
    readonly themeTokens?: ThemeTokenCategory;
  } {
    const preset = CSS_UNIT_PRESETS[presetId];
    return {
      type: "dimension",
      dimensionUnits: preset.units,
      dimensionKeywords: preset.keywords,
      dimensionDefaultUnit: preset.defaultUnit,
      dimensionAllowUnitless: preset.allowUnitless,
      themeTokens: preset.themeTokens,
    };
  }
}
