/**
 * @fileoverview Tema tip tanımları — design token modeli
 * @module theme
 */
import type { ID, Timestamp } from "../common/index";

export type ThemeMode = "light" | "dark" | "system";

export interface ThemeColors {
  readonly primary?: string;
  readonly secondary?: string;
  readonly accent?: string;
  readonly background?: string;
  readonly surface?: string;
  readonly text?: string;
  readonly textMuted?: string;
  readonly border?: string;
  readonly success?: string;
  readonly warning?: string;
  readonly error?: string;
  readonly info?: string;
}

export interface ThemeTypography {
  readonly fontFamily?: string;
  readonly fontFamilyHeading?: string;
  readonly fontSize?: string;
  readonly fontSizeSm?: string;
  readonly fontSizeLg?: string;
  readonly lineHeight?: string;
  readonly fontWeight?: string;
  readonly fontWeightBold?: string;
}

export interface ThemeSpacing {
  readonly xs?: string;
  readonly sm?: string;
  readonly md?: string;
  readonly lg?: string;
  readonly xl?: string;
  readonly xxl?: string;
}

export interface ThemeRadius {
  readonly sm?: string;
  readonly md?: string;
  readonly lg?: string;
  readonly full?: string;
}

export interface ThemeShadows {
  readonly sm?: string;
  readonly md?: string;
  readonly lg?: string;
}

export interface ThemeMotion {
  readonly duration?: string;
  readonly durationFast?: string;
  readonly easing?: string;
}

export interface Theme {
  readonly id: ID;
  readonly name: string;
  readonly mode?: ThemeMode;
  /** system modunda kullanılacak koyu tema eşlemesi */
  readonly pairedThemeId?: ID;
  /** Palet ailesi (Red, Blue, Neutral…) */
  readonly familyId?: ID;
  /** Swatch rengi (aile seçici) */
  readonly swatch?: string;
  readonly colors?: ThemeColors;
  readonly typography?: ThemeTypography;
  readonly spacing?: ThemeSpacing;
  readonly radius?: ThemeRadius;
  readonly shadows?: ThemeShadows;
  readonly motion?: ThemeMotion;
  readonly variables?: Readonly<Record<string, string>>;
  /** Kurulu eklenti / UI kit kaynağı */
  readonly extensionId?: string;
  readonly extensionVersion?: string;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}

/** Light/dark çiftinden türetilen aile özeti */
export interface ThemeFamilySummary {
  readonly id: ID;
  readonly name: string;
  readonly swatch: string;
  readonly lightThemeId: ID;
  readonly darkThemeId: ID;
}

export interface ThemeLibrary {
  readonly themes: readonly Theme[];
  readonly activeThemeId: ID;
}
