/**
 * @fileoverview Layout yapısına editör seçim / sürükle-bırak kimlikleri ekler
 * @module layout/editor-id
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import {
  BLOCK_DROPPABLE_ATTR,
  BLOCK_EDITOR_CLASS,
  BLOCK_ELEMENT_ATTR,
} from "../../modules/block/index";

const CONTAINER_TAGS = new Set([
  "div",
  "section",
  "form",
  "nav",
  "header",
  "footer",
  "article",
  "main",
  "aside",
]);

function mergeClass(existing: unknown, extra: string): string {
  const current = typeof existing === "string" ? existing : "";
  return current.includes(extra) ? current : `${current} ${extra}`.trim();
}

function hasEditorId(element: HTMLElementTypes): boolean {
  const attrs = element.attributes as Record<string, unknown> | undefined;
  return attrs?.[BLOCK_ELEMENT_ATTR] !== undefined && attrs[BLOCK_ELEMENT_ATTR] !== null;
}

function assignLayoutEditorIds(
  element: HTMLElementTypes,
  elementId: ID,
): HTMLElementTypes {
  const tag = String(element.tag);
  const isContainer = CONTAINER_TAGS.has(tag);
  const attributes = {
    ...(element.attributes ?? {}),
    [BLOCK_ELEMENT_ATTR]: elementId,
    class: mergeClass(element.attributes?.class, BLOCK_EDITOR_CLASS),
    ...(isContainer ? { [BLOCK_DROPPABLE_ATTR]: "true" } : {}),
  };

  const children = element.children?.map((child, index) =>
    assignLayoutEditorIds(child, `${elementId}-${index}` as ID),
  );

  return {
    ...element,
    attributes,
    ...(children ? { children } : {}),
  };
}

function ensureNodeIds(
  element: HTMLElementTypes,
  elementId: ID,
): { node: HTMLElementTypes; changed: boolean } {
  if (!hasEditorId(element)) {
    return { node: assignLayoutEditorIds(element, elementId), changed: true };
  }

  let changed = false;
  const children = element.children?.map((child, index) => {
    const childId = `${elementId}-${index}` as ID;
    const next = ensureNodeIds(child, childId);
    if (next.changed) changed = true;
    return next.node;
  });

  if (changed && children) {
    return {
      node: { ...element, children },
      changed: true,
    };
  }

  return { node: element, changed: false };
}

export function ensureLayoutStructureEditorIds(
  structure: HTMLElementTypes,
  layoutId: ID,
): { structure: HTMLElementTypes; changed: boolean } {
  const rootId = `lyt-${layoutId}-root` as ID;
  const result = ensureNodeIds(structure, rootId);
  return { structure: result.node, changed: result.changed };
}

export function normalizeProjectLayoutEditorIds(
  layouts: readonly Layout[] | undefined,
): { layouts: Layout[]; changed: boolean } {
  if (!layouts?.length) {
    return { layouts: [], changed: false };
  }

  let changed = false;
  const next = layouts.map((layout) => {
    const result = ensureLayoutStructureEditorIds(layout.structure, layout.id);
    if (!result.changed) return layout;
    changed = true;
    return { ...layout, structure: result.structure };
  });

  return { layouts: next, changed };
}
