/**
 * @fileoverview SPA route tip tanımları
 * @module route
 *
 * Ne iş yapar?
 * `Route`, `RouteParam` ve `RouteMeta` ile uygulama yönlendirme tanımlarını modeller.
 *
 * Nerede kullanılır?
 * - modules/project
 * - controllers/route
 * - controllers/editor
 * - controllers/builder
 */
import type { ID, Path } from "../common/index";

export type RouteParamType = "string" | "number" | "boolean";

export interface RouteParam {
  readonly type: RouteParamType;
  readonly required?: boolean;
  readonly default?: any;
  readonly validator?: (value: any) => boolean;
}

export interface RouteMeta {
  readonly title?: string;
  readonly description?: string;
  readonly keywords?: readonly string[];
  readonly requiresAuth?: boolean;
  readonly roles?: readonly string[];
  readonly permissions?: readonly string[];
  readonly cache?: boolean;
  readonly noIndex?: boolean;
}

export interface Route {
  readonly id: ID;
  readonly path: Path;
  readonly name: string;
  readonly component?: ID;
  readonly page?: ID;
  readonly layout?: ID;
  readonly meta?: RouteMeta;
  readonly children?: readonly Route[];
  readonly redirect?: Path;
  readonly params?: Readonly<Record<string, RouteParam>>;
}

