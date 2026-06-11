/**
 * @fileoverview Profesyonel tema preset'leri
 * @module theme/defaults
 */
import type { ID } from "../common/index";
import type { Theme } from "./theme.types";

export const DEFAULT_LIGHT_THEME_ID = "theme-light" as ID;
export const DEFAULT_DARK_THEME_ID = "theme-dark" as ID;
/** @deprecated DEFAULT_LIGHT_THEME_ID kullanın */
export const DEFAULT_THEME_ID = DEFAULT_LIGHT_THEME_ID;

const BASE_TYPOGRAPHY = {
  fontFamily: "Inter, system-ui, -apple-system, sans-serif",
  fontFamilyHeading: "Inter, system-ui, -apple-system, sans-serif",
  fontSize: "16px",
  fontSizeSm: "14px",
  fontSizeLg: "18px",
  lineHeight: "1.5",
  fontWeight: "400",
  fontWeightBold: "600",
} as const;

const BASE_SPACING = {
  xs: "4px",
  sm: "8px",
  md: "16px",
  lg: "24px",
  xl: "32px",
  xxl: "48px",
} as const;

const BASE_RADIUS = {
  sm: "4px",
  md: "8px",
  lg: "12px",
  full: "9999px",
} as const;

const BASE_MOTION = {
  duration: "200ms",
  durationFast: "120ms",
  easing: "cubic-bezier(0.4, 0, 0.2, 1)",
} as const;

export const DEFAULT_LIGHT_THEME: Theme = {
  id: DEFAULT_LIGHT_THEME_ID,
  name: "Açık",
  mode: "light",
  pairedThemeId: DEFAULT_DARK_THEME_ID,
  colors: {
    primary: "#2563eb",
    secondary: "#64748b",
    accent: "#7c3aed",
    background: "#ffffff",
    surface: "#f8fafc",
    text: "#0f172a",
    textMuted: "#64748b",
    border: "#e2e8f0",
    success: "#16a34a",
    warning: "#d97706",
    error: "#dc2626",
    info: "#0284c7",
  },
  typography: { ...BASE_TYPOGRAPHY },
  spacing: { ...BASE_SPACING },
  radius: { ...BASE_RADIUS },
  shadows: {
    sm: "0 1px 2px rgba(15, 23, 42, 0.06)",
    md: "0 4px 12px rgba(15, 23, 42, 0.08)",
    lg: "0 12px 32px rgba(15, 23, 42, 0.12)",
  },
  motion: { ...BASE_MOTION },
};

export const DEFAULT_DARK_THEME: Theme = {
  id: DEFAULT_DARK_THEME_ID,
  name: "Koyu",
  mode: "dark",
  pairedThemeId: DEFAULT_LIGHT_THEME_ID,
  colors: {
    primary: "#3b82f6",
    secondary: "#94a3b8",
    accent: "#a78bfa",
    background: "#0f172a",
    surface: "#1e293b",
    text: "#f1f5f9",
    textMuted: "#94a3b8",
    border: "#334155",
    success: "#22c55e",
    warning: "#f59e0b",
    error: "#ef4444",
    info: "#38bdf8",
  },
  typography: { ...BASE_TYPOGRAPHY },
  spacing: { ...BASE_SPACING },
  radius: { ...BASE_RADIUS },
  shadows: {
    sm: "0 1px 2px rgba(0, 0, 0, 0.3)",
    md: "0 4px 12px rgba(0, 0, 0, 0.4)",
    lg: "0 12px 32px rgba(0, 0, 0, 0.5)",
  },
  motion: { ...BASE_MOTION },
};

export const DEFAULT_THEME_PRESETS: readonly Theme[] = [
  DEFAULT_LIGHT_THEME,
  DEFAULT_DARK_THEME,
];

/** @deprecated DEFAULT_LIGHT_THEME kullanın */
export const DEFAULT_THEME_PRESET = DEFAULT_LIGHT_THEME;
