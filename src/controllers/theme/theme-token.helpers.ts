/**
 * @fileoverview Aktif temadan CSS token seçenekleri
 * @module theme/theme-token
 */
import type { Theme } from "../../modules/theme/index";
import { ThemeControllers } from "./theme.controllers";

export type ThemeTokenCategory = "colors" | "spacing" | "radius" | "typography" | "shadows";

export interface ThemeTokenOption {
  readonly label: string;
  readonly value: string;
  readonly cssVar: string;
  readonly category: ThemeTokenCategory;
}

const CATEGORY_PREFIX: Record<ThemeTokenCategory, string> = {
  colors: "--color-",
  spacing: "--space-",
  radius: "--radius-",
  typography: "--font-",
  shadows: "--shadow-",
};

const CATEGORY_LABELS: Record<ThemeTokenCategory, string> = {
  colors: "Renk",
  spacing: "Boşluk",
  radius: "Köşe",
  typography: "Tipografi",
  shadows: "Gölge",
};

function humanizeTokenKey(key: string): string {
  return key
    .replace(/^--/, "")
    .replace(/^(color|space|radius|font|shadow|motion)-/, "")
    .replace(/([A-Z])/g, " $1")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

export function buildThemeTokenOptions(
  theme: Theme | null | undefined,
  category: ThemeTokenCategory,
): ThemeTokenOption[] {
  if (!theme) return [];

  const prefix = CATEGORY_PREFIX[category];
  const variables = ThemeControllers.toVariables(theme);
  const options: ThemeTokenOption[] = [];

  for (const [cssVar, resolved] of Object.entries(variables)) {
    if (!cssVar.startsWith(prefix) || !resolved) continue;
    options.push({
      label: `${CATEGORY_LABELS[category]} · ${humanizeTokenKey(cssVar)}`,
      value: `var(${cssVar})`,
      cssVar,
      category,
    });
  }

  return options.sort((a, b) => a.label.localeCompare(b.label, "tr"));
}

export function resolveTokenPreview(
  doc: Document,
  tokenRef: string,
  scope?: Element | null,
): string {
  const trimmed = tokenRef.trim();
  if (!trimmed.startsWith("var(")) return trimmed;

  const match = trimmed.match(/^var\((--[\w-]+)/);
  if (!match?.[1]) return trimmed;

  const host =
    scope ??
    doc.querySelector(".wm-panel-canvas") ??
    doc.querySelector(".wm-editor") ??
    doc.documentElement;

  const computed = doc.defaultView?.getComputedStyle(host).getPropertyValue(match[1]).trim();
  return computed || trimmed;
}

export function isThemeTokenValue(value: unknown): boolean {
  return typeof value === "string" && /^var\(--[\w-]+/.test(value.trim());
}

export function refreshTokenPreviews(root: HTMLElement, scope?: Element | null): void {
  const doc = root.ownerDocument;
  for (const swatch of root.querySelectorAll<HTMLElement>("[data-token-preview]")) {
    const token = swatch.dataset.tokenPreview;
    if (!token) continue;
    const preview = resolveTokenPreview(doc, token, scope);
    if (/^#|^rgb|^hsl/i.test(preview) || preview.startsWith("color(")) {
      swatch.style.background = preview;
    } else {
      swatch.style.background = "var(--wm-color-border)";
    }
  }
}
