/**
 * @fileoverview Genel amaçlı TypeScript yardımcı tipleri.
 * @module types/utility
 *
 * Ne iş yapar?
 * `DeepPartial`, `DeepRequired`, `DeepReadonly`, `MaybePromise` gibi
 * nesne dönüşüm ve async yardımcı tiplerini sağlar.
 *
 * Nerede kullanılır?
 * - `modules/common/index.ts` — paket genel API üzerinden export
 */

export type DeepPartial<T> = { [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P] };
export type DeepRequired<T> = { [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P] };
export type DeepReadonly<T> = { readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P] };
export type ArrayElement<A extends readonly unknown[]> = A extends readonly (infer E)[] ? E : never;
export type ValueOf<T> = T[keyof T];
export type NonEmptyArray<T> = [T, ...T[]];
export type MaybePromise<T> = T | Promise<T>;

