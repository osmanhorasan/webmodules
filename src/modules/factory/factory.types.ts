/**
 * @fileoverview Factory pattern tip tanımı
 * @module factory
 *
 * Ne iş yapar?
 * Generic `Factory<T, P>` fonksiyon tipini tanımlar; isimle kayıtlı üretici fonksiyonlar için kullanılır.
 *
 * Nerede kullanılır?
 * - controllers/factory/factory.controllers.ts
 */
export type Factory<T = any, P extends any[] = any[]> = (...args: P) => T | Promise<T>;


