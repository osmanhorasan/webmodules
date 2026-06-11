/**
 * @fileoverview Sayfa içeriği + layout iskeleti birleştirme
 * @module layout/compose
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/index";

const SLOT_PRIORITY = ["main", "content", "body"] as const;

export function resolvePageLayoutId(
  page: Page,
  project: ProjectSchema,
): ID | undefined {
  if (page.layout) return page.layout;

  const routeLayout = project.routes?.find(
    (route) => route.page === page.id && route.layout,
  )?.layout;
  if (routeLayout) return routeLayout;

  return project.config?.defaultLayout;
}

export function pickContentSlotKey(layout: Layout): string {
  for (const key of SLOT_PRIORITY) {
    if (key in layout.slots) return key;
  }

  const fromStructure = findFirstSlotKey(layout.structure);
  if (fromStructure) return fromStructure;

  const slotKeys = Object.keys(layout.slots);
  return slotKeys[0] ?? "content";
}

function findFirstSlotKey(node: HTMLElementTypes): string | undefined {
  const attrs = node.attributes as Record<string, unknown> | undefined;
  const slot = attrs?.["data-slot"];
  if (typeof slot === "string" && slot.trim()) return slot;

  for (const child of node.children ?? []) {
    const found = findFirstSlotKey(child);
    if (found) return found;
  }

  return undefined;
}

function normalizePageContentForSlot(
  content: readonly HTMLElementTypes[],
): HTMLElementTypes[] {
  if (content.length !== 1) return [...content];

  const only = content[0]!;
  if (String(only.tag).toLowerCase() !== "div") return [...content];

  const attrs = only.attributes as Record<string, unknown> | undefined;
  const hasMeaningfulAttrs = attrs
    ? Object.entries(attrs).some(
        ([key, value]) =>
          value !== undefined &&
          value !== null &&
          value !== "" &&
          key !== "class",
      )
    : false;

  if (!hasMeaningfulAttrs && only.children?.length) {
    return [...only.children];
  }

  return [...content];
}

function injectIntoSlot(
  node: HTMLElementTypes,
  slotKey: string,
  content: readonly HTMLElementTypes[],
): HTMLElementTypes {
  const attrs = node.attributes as Record<string, unknown> | undefined;
  if (attrs?.["data-slot"] === slotKey) {
    const pageNodes = normalizePageContentForSlot(content);
    return {
      ...node,
      children: pageNodes.length > 0 ? pageNodes : node.children,
    };
  }

  if (!node.children?.length) return node;

  return {
    ...node,
    children: node.children.map((child) => injectIntoSlot(child, slotKey, content)),
  };
}

export function composePageWithLayout(
  layout: Layout,
  pageContent: readonly HTMLElementTypes[],
): HTMLElementTypes {
  const slotKey = pickContentSlotKey(layout);
  const structure = HTMLElementControllers.clone(layout.structure);
  return injectIntoSlot(structure, slotKey, pageContent);
}

export function buildCanvasContentForPage(
  page: Page,
  project: ProjectSchema,
): HTMLElementTypes[] {
  const layoutId = resolvePageLayoutId(page, project);
  if (!layoutId) return [...(page.content ?? [])];

  const layout = project.layouts?.find((item) => item.id === layoutId);
  if (!layout) return [...(page.content ?? [])];

  return [composePageWithLayout(layout, page.content ?? [])];
}

/** Layout ağacında `data-slot` eşleşen düğümün editör kimliği (lyt-…-root-…) */
export function findLayoutSlotEditorId(
  structure: HTMLElementTypes,
  layoutId: ID,
  slotKey: string,
): ID | undefined {
  const rootId = `lyt-${layoutId}-root` as ID;
  return findSlotEditorIdWalk(structure, slotKey, rootId);
}

function findSlotEditorIdWalk(
  node: HTMLElementTypes,
  slotKey: string,
  currentId: ID,
): ID | undefined {
  const attrs = node.attributes as Record<string, unknown> | undefined;
  if (attrs?.["data-slot"] === slotKey) return currentId;

  for (let index = 0; index < (node.children?.length ?? 0); index++) {
    const childId = `${currentId}-${index}` as ID;
    const found = findSlotEditorIdWalk(node.children![index]!, slotKey, childId);
    if (found) return found;
  }

  return undefined;
}

/** Hedef, sayfa içeriğinin yerleştiği main/content slot alanında mı? */
export function isLayoutContentSlotTarget(
  layout: Layout,
  layoutId: ID,
  targetElementId: ID,
): boolean {
  const slotId = findLayoutSlotEditorId(
    layout.structure,
    layoutId,
    pickContentSlotKey(layout),
  );
  if (!slotId) return false;
  return (
    targetElementId === slotId ||
    targetElementId.startsWith(`${slotId}-`)
  );
}

/** Main slot'a sürükle-bırak — page.content köküne veya sarmalayıcı div'e ekler */
export function insertIntoPageContentSlot(
  content: readonly HTMLElementTypes[],
  element: HTMLElementTypes,
): HTMLElementTypes[] {
  const nodes = [...content];

  if (nodes.length === 0) {
    return [element];
  }

  if (nodes.length === 1) {
    const only = nodes[0]!;
    if (String(only.tag).toLowerCase() === "div") {
      const attrs = only.attributes as Record<string, unknown> | undefined;
      const hasMeaningfulAttrs = attrs
        ? Object.entries(attrs).some(
            ([key, value]) =>
              value !== undefined &&
              value !== null &&
              value !== "" &&
              key !== "class",
          )
        : false;

      if (!hasMeaningfulAttrs) {
        return [
          {
            ...only,
            children: [...(only.children ?? []), element],
          },
        ];
      }
    }
  }

  return [...nodes, element];
}
