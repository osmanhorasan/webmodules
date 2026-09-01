/**
 * @fileoverview HTML element ağacı yardımcıları — data-wm-element-id odaklı
 * @module editor/element-tree
 */
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type { ID } from "../../modules/common/core.types";
import type { HTMLElementTypes } from "../../modules/html/html_element.types";

export interface FoundElement {
  readonly element: HTMLElementTypes;
  readonly parentId?: ID;
  readonly indexInParent: number;
}

export function getElementId(node: HTMLElementTypes): string | undefined {
  const attrs = node.attributes as Record<string, unknown> | undefined;
  if (!attrs) return undefined;

  const wmId = attrs[BLOCK_ELEMENT_ATTR];
  if (wmId !== undefined && wmId !== null) return String(wmId);

  if (attrs.id !== undefined && attrs.id !== null) return String(attrs.id);

  const dataId = attrs["data-id"];
  if (dataId !== undefined && dataId !== null) return String(dataId);

  return undefined;
}

export function findElementInTree(
  content: readonly HTMLElementTypes[],
  elementId: string,
): FoundElement | null {
  const walk = (
    nodes: readonly HTMLElementTypes[],
    parentId?: ID,
  ): FoundElement | null => {
    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index]!;
      const nodeId = getElementId(node);

      if (nodeId === elementId) {
        return { element: node, parentId, indexInParent: index };
      }

      if (node.children?.length) {
        const found = walk(node.children, nodeId ?? parentId);
        if (found) return found;
      }
    }

    return null;
  };

  return walk(content);
}

export function updateElementInTree(
  content: HTMLElementTypes[],
  elementId: string,
  updater: (element: HTMLElementTypes) => HTMLElementTypes,
): HTMLElementTypes[] | null {
  let found = false;

  const walk = (nodes: HTMLElementTypes[]): HTMLElementTypes[] =>
    nodes.map((node) => {
      const nodeId = getElementId(node);

      if (nodeId === elementId) {
        found = true;
        return updater(node);
      }

      if (node.children?.length) {
        return {
          ...node,
          children: walk([...node.children]),
        };
      }

      return node;
    });

  const updated = walk(content);
  return found ? updated : null;
}

export function removeElementFromTree(
  content: HTMLElementTypes[],
  elementId: string,
): HTMLElementTypes[] | null {
  let found = false;

  const walk = (nodes: HTMLElementTypes[]): HTMLElementTypes[] => {
    const result: HTMLElementTypes[] = [];

    for (const node of nodes) {
      const nodeId = getElementId(node);

      if (nodeId === elementId) {
        found = true;
        continue;
      }

      if (node.children?.length) {
        result.push({
          ...node,
          children: walk([...node.children]),
        });
        continue;
      }

      result.push(node);
    }

    return result;
  };

  const updated = walk(content);
  return found ? updated : null;
}

export type ElementMovePosition = "before" | "after" | "inside";

export function isDescendantInTree(
  content: readonly HTMLElementTypes[],
  ancestorId: string,
  candidateId: string,
): boolean {
  if (ancestorId === candidateId) return true;

  const located = findElementInTree(content, ancestorId);
  if (!located?.element.children?.length) return false;

  return findElementInTree(located.element.children, candidateId) !== null;
}

export function extractElementFromTree(
  content: HTMLElementTypes[],
  elementId: string,
): { tree: HTMLElementTypes[]; element: HTMLElementTypes } | null {
  let extracted: HTMLElementTypes | null = null;

  const walk = (nodes: HTMLElementTypes[]): HTMLElementTypes[] => {
    const result: HTMLElementTypes[] = [];

    for (const node of nodes) {
      const nodeId = getElementId(node);

      if (nodeId === elementId) {
        extracted = node;
        continue;
      }

      if (node.children?.length) {
        result.push({
          ...node,
          children: walk([...node.children]),
        });
        continue;
      }

      result.push(node);
    }

    return result;
  };

  const tree = walk(content);
  return extracted ? { tree, element: extracted } : null;
}

function insertIntoParentChildren(
  nodes: HTMLElementTypes[],
  parentId: string | undefined,
  index: number,
  element: HTMLElementTypes,
): HTMLElementTypes[] | null {
  if (!parentId) {
    const next = [...nodes];
    const safeIndex = Math.max(0, Math.min(index, next.length));
    next.splice(safeIndex, 0, element);
    return next;
  }

  let inserted = false;

  const walk = (current: HTMLElementTypes[]): HTMLElementTypes[] =>
    current.map((node) => {
      const nodeId = getElementId(node);

      if (nodeId === parentId) {
        inserted = true;
        const children = [...(node.children ?? [])];
        const safeIndex = Math.max(0, Math.min(index, children.length));
        children.splice(safeIndex, 0, element);
        return { ...node, children };
      }

      if (node.children?.length) {
        return { ...node, children: walk([...node.children]) };
      }

      return node;
    });

  const updated = walk(nodes);
  return inserted ? updated : null;
}

export function insertElementInside(
  content: HTMLElementTypes[],
  targetElementId: string,
  element: HTMLElementTypes,
): HTMLElementTypes[] | null {
  return insertElementRelative(content, targetElementId, element, "inside");
}

export function insertElementRelative(
  content: HTMLElementTypes[],
  targetElementId: string,
  element: HTMLElementTypes,
  position: ElementMovePosition,
): HTMLElementTypes[] | null {
  if (position === "inside") {
    return updateElementInTree(content, targetElementId, (node) => ({
      ...node,
      children: [...(node.children ?? []), element],
    }));
  }

  const located = findElementInTree(content, targetElementId);
  if (!located) return null;

  const insertIndex =
    position === "before" ? located.indexInParent : located.indexInParent + 1;

  return insertIntoParentChildren(
    content,
    located.parentId,
    insertIndex,
    element,
  );
}

export function moveElementInTree(
  content: HTMLElementTypes[],
  draggedId: string,
  targetId: string,
  position: ElementMovePosition,
): HTMLElementTypes[] | null {
  if (draggedId === targetId) return null;
  if (isDescendantInTree(content, draggedId, targetId)) return null;

  const removed = extractElementFromTree(content, draggedId);
  if (!removed) return null;

  return insertElementRelative(removed.tree, targetId, removed.element, position);
}

export function replaceElementInTree(
  content: HTMLElementTypes[],
  elementId: string,
  replacement: HTMLElementTypes,
): HTMLElementTypes[] | null {
  let found = false;

  const walk = (nodes: HTMLElementTypes[]): HTMLElementTypes[] =>
    nodes.map((node) => {
      const nodeId = getElementId(node);

      if (nodeId === elementId) {
        found = true;
        return replacement;
      }

      if (node.children?.length) {
        return {
          ...node,
          children: walk([...node.children]),
        };
      }

      return node;
    });

  const updated = walk(content);
  return found ? updated : null;
}

const APPENDABLE_TAGS = new Set([
  "div",
  "section",
  "article",
  "main",
  "header",
  "footer",
  "nav",
  "aside",
  "form",
]);

/** Kök düğüm çocuk kabul edebiliyorsa true (layout/component ekleme). */
export function canAppendChildToElement(root: HTMLElementTypes): boolean {
  const tag = String(root.tag).toLowerCase();
  return Boolean(root.children) || APPENDABLE_TAGS.has(tag);
}

export function appendChildOrReplaceRoot(
  root: HTMLElementTypes,
  element: HTMLElementTypes,
): HTMLElementTypes {
  if (canAppendChildToElement(root)) {
    return {
      ...root,
      children: [...(root.children ?? []), element],
    };
  }
  return element;
}
