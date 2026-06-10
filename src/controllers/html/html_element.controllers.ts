/**
 * @fileoverview HTML element oluşturma ve builder
 * @module html/element-utils
 *
 * Ne iş yapar?
 * `HTMLElementControllers` (create, clone, validate) ve fluent `HTMLElementBuilder` ile JSON HTML ağacı kurulur.
 *
 * Nerede kullanılır?
 * - controllers/editor
 * - controllers/render
 * - controllers/page
 * - controllers/layout
 * - controllers/component
 */
import type { HTMLElementTypes } from "../../modules/html/html_element.types";

export namespace HTMLElementControllers {
  export function create<T extends keyof HTMLElementTagNameMap>(
    tag: T,
    options?: {
      attributes?: Partial<HTMLElementTagNameMap[T] & Record<string, unknown>>;
      content?: string;
      children?: readonly HTMLElement[];
    },
  ): HTMLElementTypes<T> {
    return { tag, ...options } as HTMLElementTypes<T>;
  }

  export function clone<T extends keyof HTMLElementTagNameMap>(
    element: HTMLElementTypes<T>,
  ): HTMLElementTypes<T> {
    return {
      ...element,
      attributes: element.attributes ? { ...element.attributes } : undefined,
      children: element.children?.map((e) =>
        clone(e as HTMLElementTypes<keyof HTMLElementTagNameMap>),
      ) as unknown as readonly HTMLElementTypes<T>[],
    };
  }

  export function validate(element: HTMLElementTypes): boolean {
    return !!element.tag;
  }
}

type MutableHTMLElement<T extends keyof HTMLElementTagNameMap> = {
  -readonly [K in keyof HTMLElementTypes<T>]: HTMLElementTypes<T>[K];
};

export class HTMLElementBuilder<
  T extends keyof HTMLElementTagNameMap = keyof HTMLElementTagNameMap,
> {
  private readonly data: MutableHTMLElement<T>;

  constructor(tag: T) {
    this.data = { tag };
  }

  attributes(attributes: HTMLElementTypes<T>["attributes"]): this {
    this.data.attributes = attributes;
    return this;
  }

  content(content: string): this {
    this.data.content = content;
    return this;
  }

  children(children: readonly HTMLElementTypes[]): this {
    this.data.children = children;
    return this;
  }

  build(): HTMLElementTypes<T> {
    return this.data;
  }
}
