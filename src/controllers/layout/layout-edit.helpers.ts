/**
 * @fileoverview Layout canvas düzenleme yardımcıları
 * @module layout/layout-edit
 */
import type { ID } from "../../modules/common/index";
import type { Layout, LayoutSlot } from "../../modules/layout/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { getElementId, type FoundElement } from "../editor/element-tree";
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";

export function getLayoutFromProject(
  project: ProjectSchema,
  layoutId: ID,
): Layout {
  const layout = project.layouts?.find((entry) => entry.id === layoutId);
  if (!layout) {
    throw new Error(`Layout bulunamadı: ${layoutId}`);
  }
  return layout;
}

export function findElementInLayout(
  layout: Layout,
  elementId: string,
): FoundElement | null {
  const walk = (
    node: HTMLElementTypes,
    parentId?: ID,
    indexInParent = 0,
  ): FoundElement | null => {
    const nodeId = getElementId(node);
    if (nodeId === elementId) {
      return { element: node, parentId, indexInParent };
    }
    if (!node.children?.length) return null;
    for (let index = 0; index < node.children.length; index++) {
      const child = node.children[index]!;
      const found = walk(child, nodeId ?? parentId, index);
      if (found) return found;
    }
    return null;
  };

  return walk(layout.structure);
}

export function layoutStructureHasEditorIds(layout: Layout): boolean {
  const attrs = layout.structure.attributes as Record<string, unknown> | undefined;
  return attrs?.[BLOCK_ELEMENT_ATTR] !== undefined && attrs[BLOCK_ELEMENT_ATTR] !== null;
}

export function collectSlotsFromStructure(
  structure: HTMLElementTypes,
): Record<string, LayoutSlot> {
  const slots: Record<string, LayoutSlot> = {};

  const walk = (node: HTMLElementTypes): void => {
    const attrs = node.attributes as Record<string, unknown> | undefined;
    const slotName = attrs?.["data-slot"];
    if (typeof slotName === "string" && slotName.trim()) {
      const key = slotName.trim();
      if (!slots[key]) {
        slots[key] = {
          description: `${key} alanı`,
          required: key === "main" || key === "content",
        };
      }
    }
    node.children?.forEach(walk);
  };

  walk(structure);

  if (Object.keys(slots).length === 0) {
    slots.content = { description: "İçerik", required: true };
  }

  return slots;
}

export function countPagesUsingLayout(
  project: ProjectSchema,
  layoutId: ID,
  resolveLayoutId: (page: Page, project: ProjectSchema) => ID | undefined,
): number {
  let count = 0;
  for (const page of project.pages ?? []) {
    if (resolveLayoutId(page, project) === layoutId) {
      count += 1;
    }
  }
  return count;
}
