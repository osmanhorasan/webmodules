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
import {
  buildDefaultStyleBindOptions,
  openStyleBindPickerModal,
  type StyleBindPickerResult,
} from "./style-bind-picker.helpers";

export type StyleBindPickerOpener = (
  current?: string,
) => Promise<StyleBindPickerResult>;

export interface StyleBindMountContext {
  readonly getElement: () => HTMLElementTypes | undefined;
  readonly cssProp: string;
  readonly onElementUpdate: (element: HTMLElementTypes) => void;
  readonly mountTarget?: HTMLElement | string;
  readonly apiFieldPaths?: readonly string[];
  readonly openBindPicker?: StyleBindPickerOpener;
}

export function createStyleBindHandler(
  ctx: StyleBindMountContext,
): (() => void) | undefined {
  return () => {
    void (async () => {
      const element = ctx.getElement();
      if (!element) return;

      const current = readStyleFieldBind(element, ctx.cssProp);
      const openPicker =
        ctx.openBindPicker ??
        ((value?: string) =>
          openStyleBindPickerModal({
            mountTarget: ctx.mountTarget,
            bindOptions: buildDefaultStyleBindOptions(ctx.apiFieldPaths ?? []),
            current: value,
          }));

      const next = await openPicker(current);
      if (next === null) return;

      if (next === undefined && current) {
        const updated = writeStyleFieldBind(element, ctx.cssProp, undefined);
        ctx.onElementUpdate(updated);
        return;
      }

      if (next?.trim()) {
        const updated = writeStyleFieldBind(element, ctx.cssProp, next.trim());
        ctx.onElementUpdate(updated);
      }
    })();
  };
}

export function isFieldBindActive(
  element: HTMLElementTypes,
  cssProp: string,
): boolean {
  return isStyleFieldBound(element, cssProp);
}
