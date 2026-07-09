/**
 * @fileoverview Stil alanı bind butonu mount
 * @module ui/style-controls/style-bind-mount
 */
import type { HTMLElementTypes } from "../../../modules/html/index";
import {
  isStyleFieldBound,
  readStyleFieldBind,
  writeStyleFieldBind,
} from "./style-bind.helpers";

export interface StyleBindMountContext {
  readonly getElement: () => HTMLElementTypes | undefined;
  readonly cssProp: string;
  readonly onElementUpdate: (element: HTMLElementTypes) => void;
  /** API alan seçici; verilmezse prompt kullanılır */
  readonly pickBindKey?: (current?: string) => string | undefined;
}

export function createStyleBindHandler(
  ctx: StyleBindMountContext,
): (() => void) | undefined {
  return () => {
    const element = ctx.getElement();
    if (!element) return;

    const current = readStyleFieldBind(element, ctx.cssProp);
    const picked = ctx.pickBindKey?.(current);
    const next =
      picked !== undefined
        ? picked
        : current
          ? undefined
          : window.prompt("Veri bağlama anahtarı (ör. theme.primary, api.price):", current ?? "") ??
            undefined;

    if (next === undefined && current) {
      const updated = writeStyleFieldBind(element, ctx.cssProp, undefined);
      ctx.onElementUpdate(updated);
      return;
    }
    if (next?.trim()) {
      const updated = writeStyleFieldBind(element, ctx.cssProp, next.trim());
      ctx.onElementUpdate(updated);
    }
  };
}

export function isFieldBindActive(
  element: HTMLElementTypes,
  cssProp: string,
): boolean {
  return isStyleFieldBound(element, cssProp);
}
