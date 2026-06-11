/**
 * @fileoverview Tema şemasından form değerleri ve patch üretir
 * @module theme/schema
 */
import type { Theme } from "../../modules/theme/index";
import type { ThemePropertyField } from "../../modules/theme/theme-schema.types";
import { buildThemeFields } from "../../modules/theme/theme-schema.registry";

const NESTED_SECTIONS = [
  "colors",
  "typography",
  "spacing",
  "radius",
  "shadows",
  "motion",
] as const;

function getByPath(theme: Theme, path: string): unknown {
  if (path === "id") return theme.id;
  if (path === "name") return theme.name;
  if (path === "mode") return theme.mode ?? "light";
  if (path === "pairedThemeId") return theme.pairedThemeId ?? "";

  const parts = path.split(".");
  const section = parts[0];
  const key = parts[1];

  if (section && key && NESTED_SECTIONS.includes(section as (typeof NESTED_SECTIONS)[number])) {
    const group = theme[section as keyof Theme] as Record<string, unknown> | undefined;
    return group?.[key];
  }

  if (path.startsWith("variables.")) {
    const varKey = path.slice("variables.".length);
    return theme.variables?.[varKey];
  }

  return undefined;
}

export namespace ThemeSchemaController {
  export function buildFieldsForTheme(theme: Theme): ThemePropertyField[] {
    return buildThemeFields(theme.variables);
  }

  export function getValuesForTheme(
    theme: Theme,
    fields: readonly ThemePropertyField[],
  ): Record<string, unknown> {
    const values: Record<string, unknown> = {};
    for (const field of fields) {
      values[field.path] = getByPath(theme, field.path);
    }
    return values;
  }

  export function buildPatchFromPath(
    path: string,
    value: unknown,
  ): Partial<Theme> {
    if (path === "id") return {};

    if (path === "name") {
      return { name: String(value ?? "") };
    }

    if (path === "mode") {
      return { mode: value as Theme["mode"] };
    }

    if (path === "pairedThemeId") {
      const paired = String(value ?? "").trim();
      return { pairedThemeId: paired || undefined };
    }

    const parts = path.split(".");
    const section = parts[0];
    const key = parts[1];

    if (section && key && NESTED_SECTIONS.includes(section as (typeof NESTED_SECTIONS)[number])) {
      const normalized =
        value === undefined || value === "" ? undefined : String(value);
      return {
        [section]: {
          [key]: normalized,
        },
      } as Partial<Theme>;
    }

    if (path.startsWith("variables.")) {
      const varKey = path.slice("variables.".length);
      return {
        variables: {
          [varKey]: value === undefined || value === "" ? undefined : String(value),
        } as Theme["variables"],
      };
    }

    return {};
  }
}
