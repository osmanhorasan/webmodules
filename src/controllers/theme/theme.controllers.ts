/**
 * @fileoverview Tema oluşturma ve doğrulama
 * @module theme/utils
 *
 * Ne iş yapar?
 * `ThemeControllers` ile renk, tipografi, CSS değişkenleri oluşturulur ve tema doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/project
 * - controllers/builder
 */
import type { ID } from "../../modules/common/index";
import type {
  Theme,
  ThemeMode,
  ThemeColors,
  ThemeTypography,
} from "../../modules/theme/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

const THEME_MODES: readonly ThemeMode[] = ["light", "dark", "system"];

export namespace ThemeControllers {
  export function createColors(options?: ThemeColors): ThemeColors {
    return { ...options };
  }

  export function createTypography(options?: ThemeTypography): ThemeTypography {
    return { ...options };
  }

  export function toVariables(theme: Theme): Readonly<Record<string, string>> {
    const variables: Record<string, string> = { ...theme.variables };

    if (theme.colors) {
      for (const [key, value] of Object.entries(theme.colors)) {
        if (value) variables[`--color-${key}`] = value;
      }
    }

    if (theme.typography) {
      for (const [key, value] of Object.entries(theme.typography)) {
        if (value) variables[`--font-${key}`] = value;
      }
    }

    return variables;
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

    if (!theme.variables && (theme.colors || theme.typography)) {
      return { ...theme, variables: toVariables(theme) };
    }

    return theme;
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
