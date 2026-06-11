/**
 * @fileoverview Tema oluşturma, birleştirme ve CSS değişken üretimi
 * @module theme/utils
 */
import type { ID } from "../../modules/common/index";
import type {
  Theme,
  ThemeMode,
  ThemeColors,
  ThemeTypography,
  ThemeSpacing,
  ThemeRadius,
  ThemeShadows,
  ThemeMotion,
} from "../../modules/theme/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

const THEME_MODES: readonly ThemeMode[] = ["light", "dark", "system"];

const TOKEN_PREFIXES = {
  colors: "--color-",
  typography: "--font-",
  spacing: "--space-",
  radius: "--radius-",
  shadows: "--shadow-",
  motion: "--motion-",
} as const;

type StringMap = Record<string, string | undefined>;

function mergeSection<T extends StringMap>(current?: T, patch?: T): T | undefined {
  if (!current && !patch) return undefined;
  const merged = { ...current, ...patch } as T;
  for (const [key, value] of Object.entries(merged)) {
    if (value === undefined) {
      delete (merged as StringMap)[key];
    }
  }
  return merged;
}

export namespace ThemeControllers {
  export function createColors(options?: ThemeColors): ThemeColors {
    return { ...options };
  }

  export function createTypography(options?: ThemeTypography): ThemeTypography {
    return { ...options };
  }

  export function toVariables(theme: Theme): Readonly<Record<string, string>> {
    const variables: Record<string, string> = {};

    const applySection = (
      section: Record<string, string | undefined> | undefined,
      prefix: string,
    ) => {
      if (!section) return;
      for (const [key, value] of Object.entries(section)) {
        if (value) variables[`${prefix}${key}`] = value;
      }
    };

    applySection(theme.colors as Record<string, string | undefined>, TOKEN_PREFIXES.colors);
    applySection(theme.typography as Record<string, string | undefined>, TOKEN_PREFIXES.typography);
    applySection(theme.spacing as Record<string, string | undefined>, TOKEN_PREFIXES.spacing);
    applySection(theme.radius as Record<string, string | undefined>, TOKEN_PREFIXES.radius);
    applySection(theme.shadows as Record<string, string | undefined>, TOKEN_PREFIXES.shadows);
    applySection(theme.motion as Record<string, string | undefined>, TOKEN_PREFIXES.motion);

    return { ...variables, ...theme.variables };
  }

  export function toCss(theme: Theme, selector = ":root"): string {
    const variables = toVariables(theme);
    const declarations = Object.entries(variables)
      .map(([key, value]) => `  ${key}: ${value};`)
      .join("\n");
    return `${selector} {\n${declarations}\n}`;
  }

  export function create(
    id: ID,
    name: string,
    options?: Partial<Theme>,
  ): Theme {
    const theme: Theme = {
      id,
      name,
      ...options,
    };

    return refreshVariables(theme);
  }

  export function mergeTheme(current: Theme, patch: Partial<Theme>): Theme {
    const merged: Theme = {
      ...current,
      ...patch,
      id: current.id,
      colors: mergeSection(
        current.colors as StringMap | undefined,
        patch.colors as StringMap | undefined,
      ) as ThemeColors | undefined,
      typography: mergeSection(
        current.typography as StringMap | undefined,
        patch.typography as StringMap | undefined,
      ) as ThemeTypography | undefined,
      spacing: mergeSection(
        current.spacing as StringMap | undefined,
        patch.spacing as StringMap | undefined,
      ) as ThemeSpacing | undefined,
      radius: mergeSection(
        current.radius as StringMap | undefined,
        patch.radius as StringMap | undefined,
      ) as ThemeRadius | undefined,
      shadows: mergeSection(
        current.shadows as StringMap | undefined,
        patch.shadows as StringMap | undefined,
      ) as ThemeShadows | undefined,
      motion: mergeSection(
        current.motion as StringMap | undefined,
        patch.motion as StringMap | undefined,
      ) as ThemeMotion | undefined,
      variables: patch.variables
        ? { ...current.variables, ...patch.variables }
        : current.variables,
    };

    return refreshVariables(merged);
  }

  export function patchTheme(current: Theme, patch: Partial<Theme>): Theme {
    return mergeTheme(current, patch);
  }

  export function refreshVariables(theme: Theme): Theme {
    const generated = toVariables({ ...theme, variables: undefined });
    const customOnly: Record<string, string> = {};

    if (theme.variables) {
      for (const [key, value] of Object.entries(theme.variables)) {
        const isGenerated =
          key.startsWith(TOKEN_PREFIXES.colors) ||
          key.startsWith(TOKEN_PREFIXES.typography) ||
          key.startsWith(TOKEN_PREFIXES.spacing) ||
          key.startsWith(TOKEN_PREFIXES.radius) ||
          key.startsWith(TOKEN_PREFIXES.shadows) ||
          key.startsWith(TOKEN_PREFIXES.motion);
        if (!isGenerated) {
          customOnly[key] = value;
        }
      }
    }

    return {
      ...theme,
      variables: { ...generated, ...customOnly },
    };
  }

  export function resolveForRuntime(
    theme: Theme,
    themes: readonly Theme[],
    prefersDark = false,
  ): Theme {
    if (theme.mode !== "system") {
      return refreshVariables(theme);
    }

    if (prefersDark) {
      const paired = theme.pairedThemeId
        ? themes.find((item) => item.id === theme.pairedThemeId)
        : themes.find((item) => item.mode === "dark" && item.id !== theme.id);

      if (paired) {
        return refreshVariables({ ...paired, mode: "dark" });
      }
    }

    return refreshVariables({ ...theme, mode: prefersDark ? "dark" : "light" });
  }

  export function validate(theme: Theme): ValidationResult {
    const errors: ValidationError[] = [];

    if (!theme.id)
      errors.push({
        field: "id",
        message: "Theme ID is required",
        code: "REQUIRED",
      });
    if (!theme.name)
      errors.push({
        field: "name",
        message: "Theme name is required",
        code: "REQUIRED",
      });
    if (theme.mode && !THEME_MODES.includes(theme.mode))
      errors.push({
        field: "mode",
        message: "Theme mode is invalid",
        code: "INVALID",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createTheme(
  id: ID,
  name: string,
  options?: Partial<Theme>,
): Theme {
  return ThemeControllers.create(id, name, options);
}
