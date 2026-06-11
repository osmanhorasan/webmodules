/**
 * @fileoverview Tema form alanı şeması — design token grupları
 * @module theme/schema
 */
import type { ThemePropertyField } from "./theme-schema.types";

export const THEME_PROPERTY_FIELDS: readonly ThemePropertyField[] = [
  { path: "id", label: "ID", type: "string", section: "Genel", readOnly: true },
  { path: "name", label: "Tema Adı", type: "string", section: "Genel", placeholder: "Açık" },
  {
    path: "mode",
    label: "Mod",
    type: "select",
    section: "Genel",
    options: [
      { label: "Açık", value: "light" },
      { label: "Koyu", value: "dark" },
      { label: "Sistem", value: "system" },
    ],
  },
  { path: "pairedThemeId", label: "Eşleşen Tema (system)", type: "string", section: "Genel", placeholder: "theme-dark" },
  { path: "colors.primary", label: "Primary", type: "color", section: "Renkler" },
  { path: "colors.secondary", label: "Secondary", type: "color", section: "Renkler" },
  { path: "colors.accent", label: "Accent", type: "color", section: "Renkler" },
  { path: "colors.background", label: "Background", type: "color", section: "Renkler" },
  { path: "colors.surface", label: "Surface", type: "color", section: "Renkler" },
  { path: "colors.text", label: "Text", type: "color", section: "Renkler" },
  { path: "colors.textMuted", label: "Text Muted", type: "color", section: "Renkler" },
  { path: "colors.border", label: "Border", type: "color", section: "Renkler" },
  { path: "colors.success", label: "Success", type: "color", section: "Durum Renkleri" },
  { path: "colors.warning", label: "Warning", type: "color", section: "Durum Renkleri" },
  { path: "colors.error", label: "Error", type: "color", section: "Durum Renkleri" },
  { path: "colors.info", label: "Info", type: "color", section: "Durum Renkleri" },
  { path: "typography.fontFamily", label: "Font Family", type: "string", section: "Tipografi", placeholder: "Inter, sans-serif" },
  { path: "typography.fontFamilyHeading", label: "Heading Font", type: "string", section: "Tipografi" },
  { path: "typography.fontSize", label: "Base Size", type: "string", section: "Tipografi", placeholder: "16px" },
  { path: "typography.fontSizeSm", label: "Small Size", type: "string", section: "Tipografi", placeholder: "14px" },
  { path: "typography.fontSizeLg", label: "Large Size", type: "string", section: "Tipografi", placeholder: "18px" },
  { path: "typography.lineHeight", label: "Line Height", type: "string", section: "Tipografi", placeholder: "1.5" },
  { path: "typography.fontWeight", label: "Font Weight", type: "string", section: "Tipografi", placeholder: "400" },
  { path: "typography.fontWeightBold", label: "Bold Weight", type: "string", section: "Tipografi", placeholder: "600" },
  { path: "spacing.xs", label: "XS", type: "string", section: "Spacing", placeholder: "4px" },
  { path: "spacing.sm", label: "SM", type: "string", section: "Spacing", placeholder: "8px" },
  { path: "spacing.md", label: "MD", type: "string", section: "Spacing", placeholder: "16px" },
  { path: "spacing.lg", label: "LG", type: "string", section: "Spacing", placeholder: "24px" },
  { path: "spacing.xl", label: "XL", type: "string", section: "Spacing", placeholder: "32px" },
  { path: "spacing.xxl", label: "XXL", type: "string", section: "Spacing", placeholder: "48px" },
  { path: "radius.sm", label: "SM", type: "string", section: "Radius", placeholder: "4px" },
  { path: "radius.md", label: "MD", type: "string", section: "Radius", placeholder: "8px" },
  { path: "radius.lg", label: "LG", type: "string", section: "Radius", placeholder: "12px" },
  { path: "radius.full", label: "Full", type: "string", section: "Radius", placeholder: "9999px" },
  { path: "shadows.sm", label: "SM", type: "string", section: "Gölgeler", placeholder: "0 1px 2px ..." },
  { path: "shadows.md", label: "MD", type: "string", section: "Gölgeler" },
  { path: "shadows.lg", label: "LG", type: "string", section: "Gölgeler" },
  { path: "motion.duration", label: "Duration", type: "string", section: "Animasyon", placeholder: "200ms" },
  { path: "motion.durationFast", label: "Fast Duration", type: "string", section: "Animasyon", placeholder: "120ms" },
  { path: "motion.easing", label: "Easing", type: "string", section: "Animasyon", placeholder: "cubic-bezier(...)" },
];

const KNOWN_VARIABLE_PREFIXES = [
  "--color-",
  "--font-",
  "--space-",
  "--radius-",
  "--shadow-",
  "--motion-",
];

export function buildThemeFields(
  variables?: Readonly<Record<string, string>>,
): ThemePropertyField[] {
  const fields: ThemePropertyField[] = [...THEME_PROPERTY_FIELDS];
  const knownPaths = new Set(fields.map((field) => field.path));

  if (!variables) return fields;

  for (const [key, value] of Object.entries(variables)) {
    const path = `variables.${key}`;
    if (knownPaths.has(path)) continue;
    if (KNOWN_VARIABLE_PREFIXES.some((prefix) => key.startsWith(prefix))) continue;

    fields.push({
      path,
      label: key,
      type: "string",
      section: "Özel CSS",
    });
    knownPaths.add(path);
  }

  return fields;
}
