/**
 * @fileoverview HTML element utility functions
 * @module html/element-utils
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
