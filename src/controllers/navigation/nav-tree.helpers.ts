/**
 * @fileoverview Navigasyon öğe ağacı sıralama yardımcıları
 * @module navigation/tree
 */
import type { ID } from "../../modules/common/index";
import type { NavigationItem } from "../../modules/navigation/index";

export type NavInsertPosition = "before" | "after" | "inside";

type WritableNavigationItem = {
  id: ID;
  label: string;
  icon?: string;
  route?: NavigationItem["route"];
  url?: string;
  children?: WritableNavigationItem[];
  order?: number;
  visible?: boolean;
  roles?: readonly string[];
  badge?: NavigationItem["badge"];
};

function cloneItems(items: readonly NavigationItem[]): WritableNavigationItem[] {
  return items.map((item) => ({
    ...item,
    children: item.children ? cloneItems(item.children) : undefined,
  }));
}

function findItemMutable(
  items: WritableNavigationItem[],
  id: ID,
): WritableNavigationItem | undefined {
  for (const item of items) {
    if (item.id === id) {
      return item;
    }
    if (item.children?.length) {
      const found = findItemMutable(item.children, id);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

function findParentList(
  items: WritableNavigationItem[],
  id: ID,
): { list: WritableNavigationItem[]; index: number } | null {
  for (let index = 0; index < items.length; index++) {
    if (items[index].id === id) {
      return { list: items, index };
    }
    const children = items[index].children;
    if (children?.length) {
      const nested = findParentList(children, id);
      if (nested) {
        return nested;
      }
    }
  }
  return null;
}

function extractItem(
  items: WritableNavigationItem[],
  id: ID,
): WritableNavigationItem | null {
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    if (item.id === id) {
      return items.splice(index, 1)[0] ?? null;
    }
    if (item.children?.length) {
      const removed = extractItem(item.children, id);
      if (removed) {
        return removed;
      }
    }
  }
  return null;
}

function isDescendant(
  items: readonly NavigationItem[],
  ancestorId: ID,
  descendantId: ID,
): boolean {
  const ancestor = findItemMutable(cloneItems(items), ancestorId);
  if (!ancestor?.children?.length) {
    return false;
  }

  const walk = (nodes: readonly NavigationItem[]): boolean => {
    for (const node of nodes) {
      if (node.id === descendantId) {
        return true;
      }
      if (node.children?.length && walk(node.children)) {
        return true;
      }
    }
    return false;
  };

  return walk(ancestor.children);
}

function assignOrder(items: WritableNavigationItem[], start = 0): number {
  let order = start;
  for (const item of items) {
    item.order = order;
    order += 1;
    if (item.children?.length) {
      order = assignOrder(item.children, order);
    }
  }
  return order;
}

export function findNavigationItem(
  items: readonly NavigationItem[],
  id: ID,
): NavigationItem | undefined {
  for (const item of items) {
    if (item.id === id) {
      return item;
    }
    if (item.children?.length) {
      const found = findNavigationItem(item.children, id);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

export function moveNavigationItem(
  items: readonly NavigationItem[],
  sourceId: ID,
  targetId: ID,
  position: NavInsertPosition,
): NavigationItem[] | null {
  if (sourceId === targetId) {
    return null;
  }

  if (
    position === "inside" &&
    isDescendant(items, sourceId, targetId)
  ) {
    return null;
  }

  const tree = cloneItems(items);
  const removed = extractItem(tree, sourceId);
  if (!removed) {
    return null;
  }

  if (position === "inside") {
    const target = findItemMutable(tree, targetId);
    if (!target) {
      return null;
    }
    const children = [...(target.children ?? []), removed];
    target.children = children;
    assignOrder(tree);
    return tree;
  }

  const targetLoc = findParentList(tree, targetId);
  if (!targetLoc) {
    return null;
  }

  const insertIndex =
    position === "before" ? targetLoc.index : targetLoc.index + 1;
  targetLoc.list.splice(insertIndex, 0, removed);
  assignOrder(tree);
  return tree;
}
