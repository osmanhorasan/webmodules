/**
 * @fileoverview Primary renkten light/dark tema çifti üretimi
 * @module theme/palette
 */
import type { ID } from "../../modules/common/index";
import type { Theme, ThemeColors } from "../../modules/theme/index";
import {
  BASE_MOTION,
  BASE_RADIUS,
  BASE_SPACING,
  BASE_TYPOGRAPHY,
} from "../../modules/theme/theme.defaults";

export interface GenerateThemeFamilyInput {
  readonly name: string;
  readonly primary: string;
  readonly secondary?: string;
  readonly accent?: string;
  readonly familyId?: ID;
  readonly lightThemeId?: ID;
  readonly darkThemeId?: ID;
}

export interface ThemeFamilyPair {
  readonly light: Theme;
  readonly dark: Theme;
  readonly familyId: ID;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): Rgb | null {
  const raw = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(raw) && !/^[0-9a-fA-F]{3}$/.test(raw)) {
    return null;
  }
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b]
    .map((n) => clampByte(n).toString(16).padStart(2, "0"))
    .join("")}`;
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

/** t=0 aynı renk, t=1 beyaz */
export function lightenHex(hex: string, t: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  return toHex(mix(rgb, { r: 255, g: 255, b: 255 }, t));
}

/** t=0 aynı renk, t=1 siyah */
export function darkenHex(hex: string, t: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  return toHex(mix(rgb, { r: 0, g: 0, b: 0 }, t));
}

function normalizePrimary(primary: string): string {
  const parsed = parseHex(primary);
  return parsed ? toHex(parsed) : "#2563eb";
}

function buildLightColors(
  primary: string,
  secondary?: string,
  accent?: string,
): ThemeColors {
  return {
    primary,
    secondary: secondary ?? "#64748b",
    accent: accent ?? lightenHex(primary, 0.15),
    background: "#ffffff",
    surface: "#f8fafc",
    text: "#0f172a",
    textMuted: "#64748b",
    border: "#e2e8f0",
    success: "#16a34a",
    warning: "#d97706",
    error: "#dc2626",
    info: "#0284c7",
  };
}

function buildDarkColors(
  primary: string,
  secondary?: string,
  accent?: string,
): ThemeColors {
  const darkPrimary = lightenHex(primary, 0.28);
  return {
    primary: darkPrimary,
    secondary: secondary ?? "#94a3b8",
    accent: accent ?? lightenHex(primary, 0.35),
    background: "#0f172a",
    surface: "#1e293b",
    text: "#f1f5f9",
    textMuted: "#94a3b8",
    border: "#334155",
    success: "#22c55e",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#38bdf8",
  };
}

/**
 * Primary (swatch) renginden bağlı light+dark Theme çifti üretir.
 */
export function generateThemeFamilyPair(
  input: GenerateThemeFamilyInput,
): ThemeFamilyPair {
  const primary = normalizePrimary(input.primary);
  const stamp = Date.now();
  const familyId = input.familyId ?? (`family-${stamp}` as ID);
  const lightId = input.lightThemeId ?? (`theme-${stamp}-light` as ID);
  const darkId = input.darkThemeId ?? (`theme-${stamp}-dark` as ID);
  const name = input.name.trim() || "Tema";

  const shared = {
    familyId,
    swatch: primary,
    typography: { ...BASE_TYPOGRAPHY },
    spacing: { ...BASE_SPACING },
    radius: { ...BASE_RADIUS },
    motion: { ...BASE_MOTION },
  };

  const light: Theme = {
    id: lightId,
    name,
    mode: "light",
    pairedThemeId: darkId,
    colors: buildLightColors(primary, input.secondary, input.accent),
    shadows: {
      sm: "0 1px 2px rgba(15, 23, 42, 0.06)",
      md: "0 4px 12px rgba(15, 23, 42, 0.08)",
      lg: "0 12px 32px rgba(15, 23, 42, 0.12)",
    },
    ...shared,
  };

  const dark: Theme = {
    id: darkId,
    name,
    mode: "dark",
    pairedThemeId: lightId,
    colors: buildDarkColors(primary, input.secondary, input.accent),
    shadows: {
      sm: "0 1px 2px rgba(0, 0, 0, 0.3)",
      md: "0 4px 12px rgba(0, 0, 0, 0.4)",
      lg: "0 12px 32px rgba(0, 0, 0, 0.5)",
    },
    ...shared,
  };

  return { light, dark, familyId };
}
