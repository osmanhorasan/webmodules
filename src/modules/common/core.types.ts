/**
 * @fileoverview Core type definitions
 * @module types/core
 */

export type Brand<T, B> = T & { readonly __brand: B };
export type BrandedID<T extends string = string> = Brand<string, T>;

export type ComponentID = BrandedID<"ComponentID">;
export type PageID = BrandedID<"PageID">;
export type LayoutID = BrandedID<"LayoutID">;
export type AssetID = BrandedID<"AssetID">;
export type RouteID = BrandedID<"RouteID">;
export type NavigationID = BrandedID<"NavigationID">;
export type ThemeID = BrandedID<"ThemeID">;
export type ID = string;

export type Timestamp = string & { readonly __timestamp: unique symbol };
export type Path = string & { readonly __path: unique symbol };
export type Selector = string & { readonly __selector: unique symbol };

