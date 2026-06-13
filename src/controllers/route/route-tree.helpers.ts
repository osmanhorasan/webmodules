/**
 * @fileoverview Route ağacı sıralama yardımcıları
 * @module route/tree
 */
import type { ID } from "../../modules/common/index";
import type { Route } from "../../modules/route/index";

export type RouteInsertPosition = "before" | "after" | "inside";

type WritableRoute = {
  id: ID;
  path: Route["path"];
  name: string;
  component?: ID;
  page?: ID;
  layout?: ID;
  meta?: Route["meta"];
  children?: WritableRoute[];
  redirect?: Route["redirect"];
  params?: Route["params"];
};

function cloneRoutes(routes: readonly Route[]): WritableRoute[] {
  return routes.map((route) => ({
    ...route,
    children: route.children ? cloneRoutes(route.children) : undefined,
  }));
}

function findRouteMutable(
  routes: WritableRoute[],
  id: ID,
): WritableRoute | undefined {
  for (const route of routes) {
    if (route.id === id) {
      return route;
    }
    if (route.children?.length) {
      const found = findRouteMutable(route.children, id);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

function findParentList(
  routes: WritableRoute[],
  id: ID,
): { list: WritableRoute[]; index: number } | null {
  for (let index = 0; index < routes.length; index++) {
    if (routes[index].id === id) {
      return { list: routes, index };
    }
    const children = routes[index].children;
    if (children?.length) {
      const nested = findParentList(children, id);
      if (nested) {
        return nested;
      }
    }
  }
  return null;
}

function extractRoute(
  routes: WritableRoute[],
  id: ID,
): WritableRoute | null {
  for (let index = 0; index < routes.length; index++) {
    const route = routes[index];
    if (route.id === id) {
      return routes.splice(index, 1)[0] ?? null;
    }
    if (route.children?.length) {
      const removed = extractRoute(route.children, id);
      if (removed) {
        return removed;
      }
    }
  }
  return null;
}

function isDescendant(
  routes: readonly Route[],
  ancestorId: ID,
  descendantId: ID,
): boolean {
  const ancestor = findRouteMutable(cloneRoutes(routes), ancestorId);
  if (!ancestor?.children?.length) {
    return false;
  }

  const walk = (nodes: readonly Route[]): boolean => {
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

export function findRouteInTree(
  routes: readonly Route[],
  id: ID,
): Route | undefined {
  for (const route of routes) {
    if (route.id === id) {
      return route;
    }
    if (route.children?.length) {
      const found = findRouteInTree(route.children, id);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

export function moveRoute(
  routes: readonly Route[],
  sourceId: ID,
  targetId: ID,
  position: RouteInsertPosition,
): Route[] | null {
  if (sourceId === targetId) {
    return null;
  }

  if (position === "inside" && isDescendant(routes, sourceId, targetId)) {
    return null;
  }

  const tree = cloneRoutes(routes);
  const removed = extractRoute(tree, sourceId);
  if (!removed) {
    return null;
  }

  if (position === "inside") {
    const target = findRouteMutable(tree, targetId);
    if (!target) {
      return null;
    }
    target.children = [...(target.children ?? []), removed];
    return tree;
  }

  const targetLoc = findParentList(tree, targetId);
  if (!targetLoc) {
    return null;
  }

  const insertIndex =
    position === "before" ? targetLoc.index : targetLoc.index + 1;
  targetLoc.list.splice(insertIndex, 0, removed);
  return tree;
}
