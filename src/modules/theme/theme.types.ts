/**
 * @fileoverview Tema tip tanımları
 * @module theme
 *
 * Ne iş yapar?
 * `Theme`, `ThemeColors`, `ThemeTypography` ve `ThemeMode` ile renk/tipografi temalarını modeller.
 *
 * Nerede kullanılır?
 * - modules/project
 * - controllers/theme
 * - controllers/editor
 * - controllers/builder
 */
import type { ID, Timestamp } from "../common/index";

export type ThemeMode = "light" | "dark" | "system";

export interface ThemeColors {
  readonly primary?: string;
  readonly secondary?: string;
  readonly background?: string;
  readonly surface?: string;
  readonly text?: string;
  readonly border?: string;
}

export interface ThemeTypography {
  readonly fontFamily?: string;
  readonly fontSize?: string;
  readonly lineHeight?: string;
}

export interface Theme {
  readonly id: ID;
  readonly name: string;
  readonly mode?: ThemeMode;
  readonly colors?: ThemeColors;
  readonly typography?: ThemeTypography;
  readonly variables?: Readonly<Record<string, string>>;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}
