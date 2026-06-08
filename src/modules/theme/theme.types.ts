/**
 * @fileoverview Theme type definitions
 * @module theme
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
