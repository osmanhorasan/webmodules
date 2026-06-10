/**
 * @fileoverview JSON tabanlı HTML element ağacı tip tanımları.
 * @module html
 *
 * Ne iş yapar?
 * DOM yerine serileştirilebilir JSON formatında HTML yapısını tanımlar.
 * `tag`, `attributes`, `content` ve `children` alanlarıyla iç içe element ağacı kurulur.
 *
 * Nerede kullanılır?
 * - `modules/page`, `modules/layout`, `modules/component` — sayfa ve bileşen içerikleri
 * - `controllers/html`, `controllers/render`, `controllers/editor` — oluşturma ve render
 * - `modules/guards/type-guards.ts` — runtime tip kontrolü
 */
export type HTMLElementTypes<
  T extends keyof HTMLElementTagNameMap = keyof HTMLElementTagNameMap,
> = {
  readonly tag: T;
  readonly attributes?: Partial<
    HTMLElementTagNameMap[T] & Record<string, unknown>
  >;
  readonly content?: string;
  readonly children?: readonly HTMLElementTypes[];
};
