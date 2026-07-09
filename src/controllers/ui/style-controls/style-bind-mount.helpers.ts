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
  readonly element: HTMLElementTypes;
  readonly cssProp: string;
  readonly onElementUpdate: (element: HTMLElementTypes) => void;
}

export function createStyleBindHandler(
  ctx: StyleBindMountContext,
): (() => void) | undefined {
  return () => {
    const current = readStyleFieldBind(ctx.element, ctx.cssProp);
    const next = current
      ? undefined
      : window.prompt("Veri bağlama anahtarı:", current ?? "") ?? undefined;
    if (next === undefined && current) {
      const updated = writeStyleFieldBind(ctx.element, ctx.cssProp, undefined);
      ctx.onElementUpdate(updated);
      return;
    }
    if (next?.trim()) {
      const updated = writeStyleFieldBind(ctx.element, ctx.cssProp, next.trim());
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
