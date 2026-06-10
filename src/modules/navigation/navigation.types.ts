/**
 * @fileoverview Navigasyon menü tip tanımları
 * @module navigation
 *
 * Ne iş yapar?
 * `Navigation`, `NavigationItem` ve `Badge` ile header/footer/sidebar menülerini modeller.
 *
 * Nerede kullanılır?
 * - modules/project
 * - controllers/navigation
 * - controllers/editor
 * - controllers/builder
 */
import type { ID, Path } from "../common/index";

export type NavigationType = "header" | "footer" | "sidebar" | "breadcrumb" | "tabs" | "menu";
export type NavigationPosition = "left" | "right" | "center" | "top" | "bottom";

export interface Badge {
  readonly text: string;
  readonly color?: string;
  readonly variant?: "default" | "primary" | "secondary" | "success" | "warning" | "error";
}

export interface NavigationItem {
  readonly id: ID;
  readonly label: string;
  readonly icon?: string;
  readonly route?: Path;
  readonly url?: string;
  readonly children?: readonly NavigationItem[];
  readonly order?: number;
  readonly visible?: boolean;
  readonly roles?: readonly string[];
  readonly badge?: Badge;
}

export interface Navigation {
  readonly id: ID;
  readonly name: string;
  readonly type: NavigationType;
  readonly items: readonly NavigationItem[];
  readonly position?: NavigationPosition;
  readonly sticky?: boolean;
  readonly mobileMenu?: boolean;
}

