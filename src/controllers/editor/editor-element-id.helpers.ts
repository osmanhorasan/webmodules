/**
 * @fileoverview Sayfa / layout HTML ağacına eksik editör kimlikleri ekler
 * @module editor/element-id
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Page } from "../../modules/page/index";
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

/** Eksik kök + çocuklara data-wm-element-id / droppable atar */
export function assignTreeEditorIds(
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
    assignTreeEditorIds(child, `${elementId}-${index}` as ID),
  );

  return {
    ...element,
    attributes,
    ...(children ? { children } : {}),
  };
}

export function ensureNodeEditorIds(
  element: HTMLElementTypes,
  elementId: ID,
): { node: HTMLElementTypes; changed: boolean } {
  if (!hasEditorId(element)) {
    return { node: assignTreeEditorIds(element, elementId), changed: true };
  }

  const actualId = String(
    (element.attributes as Record<string, unknown>)[BLOCK_ELEMENT_ATTR],
  ) as ID;

  let changed = false;
  const children = element.children?.map((child, index) => {
    const childId = `${actualId}-${index}` as ID;
    const next = ensureNodeEditorIds(child, childId);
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

export function ensurePageContentEditorIds(
  content: readonly HTMLElementTypes[],
  pageId: ID,
): { content: HTMLElementTypes[]; changed: boolean } {
  let changed = false;
  const next = content.map((element, index) => {
    const rootId = `pg-${pageId}-${index}` as ID;
    const result = ensureNodeEditorIds(element, rootId);
    if (result.changed) changed = true;
    return result.node;
  });
  return { content: next, changed };
}

export function normalizeProjectPageEditorIds(
  pages: readonly Page[] | undefined,
): { pages: Page[]; changed: boolean } {
  if (!pages?.length) {
    return { pages: [], changed: false };
  }

  let changed = false;
  const next = pages.map((page) => {
    const content = page.content ?? [];
    const result = ensurePageContentEditorIds(content, page.id);
    if (!result.changed) return page;
    changed = true;
    return { ...page, content: result.content };
  });

  return { pages: next, changed };
}
