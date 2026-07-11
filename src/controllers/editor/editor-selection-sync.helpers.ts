/**
 * @fileoverview Seçim / canvas DOM id ve highlight yardımcıları
 * @module editor/selection-sync
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type { LocatedEditableElement } from "../layout/layout-element-resolution.helpers";

export function resolveElementDomId(
  element?: HTMLElementTypes,
): ID | undefined {
  if (!element?.attributes) return undefined;
  const attrs = element.attributes as Record<string, unknown>;
  const value = attrs[BLOCK_ELEMENT_ATTR];
  return value === undefined || value === null ? undefined : String(value);
}

export function highlightCanvasElement(
  canvas: HTMLElement,
  elementId?: ID,
): void {
  if (!elementId) return;

  const el = canvas.querySelector(`[${BLOCK_ELEMENT_ATTR}="${elementId}"]`);
  if (!(el instanceof HTMLElement)) return;

  el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  el.classList.add("wm-block-just-added");
  setTimeout(() => el.classList.remove("wm-block-just-added"), 1200);
}

export type FindEditableElementFn = (
  project: ProjectSchema,
  page: Page,
  elementId: string,
) => LocatedEditableElement | null;

export interface SyncSelectionAfterRenderResult {
  readonly clear: boolean;
  readonly elementId?: string;
  readonly located?: LocatedEditableElement;
}

/** Render sonrası seçimin hâlâ geçerli olup olmadığını hesaplar */
export function resolveSelectionAfterRender(
  project: ProjectSchema,
  page: Page,
  selectedId: string | undefined,
  findEditable: FindEditableElementFn,
): SyncSelectionAfterRenderResult {
  if (!selectedId) {
    return { clear: false };
  }
  const located = findEditable(project, page, selectedId);
  if (!located) {
    return { clear: true };
  }
  return { clear: false, elementId: selectedId, located };
}

export function isCanvasInteractionBlocked(options: {
  readonly dragDropDragging: boolean;
  readonly resizing: boolean;
  readonly reordering: boolean;
}): boolean {
  return (
    options.dragDropDragging || options.resizing || options.reordering
  );
}
