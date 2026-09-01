/**
 * @fileoverview Route koleksiyon CRUD, sıralama ve navigate çözümlemesi
 * @module editor/route-ops
 */
import type { ID, Path } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { Route } from "../../modules/route/index";
import {
  moveRoute,
  type RouteInsertPosition,
} from "../route/route-tree.helpers";
import { removeCollectionItem, updateCollectionItem } from "./editor-collection.helpers";

export type NavigateResolution =
  | { kind: "not-found"; path: Path }
  | { kind: "page"; route: Route; pageId: ID }
  | { kind: "redirect"; route: Route; path: Path }
  | { kind: "noop"; route: Route };

export function applyAddRoute(
  project: ProjectSchema,
  route: Route,
): ProjectSchema {
  return { ...project, routes: [...(project.routes || []), route] };
}

export function applyUpdateRoute(
  project: ProjectSchema,
  routeId: ID,
  updates: Partial<Route>,
): { project: ProjectSchema; updated: Route } {
  const { items, updated } = updateCollectionItem(
    project.routes,
    routeId,
    (route) => ({
      ...route,
      ...updates,
      id: routeId,
    }),
    `Route bulunamadı: ${routeId}`,
  );
  return { project: { ...project, routes: items }, updated };
}

export function applyRemoveRoute(
  project: ProjectSchema,
  routeId: ID,
): ProjectSchema {
  const { items } = removeCollectionItem(
    project.routes,
    routeId,
    `Route bulunamadı: ${routeId}`,
  );
  return { ...project, routes: items };
}

export function applyReorderRoute(
  project: ProjectSchema,
  sourceId: ID,
  targetId: ID,
  position: RouteInsertPosition,
): ProjectSchema | null {
  const next = moveRoute(project.routes ?? [], sourceId, targetId, position);
  if (!next) return null;
  return { ...project, routes: next };
}

export function createRouteLinkElement(route: Route): HTMLElementTypes {
  return {
    tag: "a",
    innerHTML: "",
    attributes: {
      href: route.path,
      "data-route-id": route.id,
      class: "route-link",
    },
    content: route.name,
  } as HTMLElementTypes;
}

export function resolveNavigate(
  routes: readonly Route[] | undefined,
  path: Path,
): NavigateResolution {
  const route = routes?.find((entry) => entry.path === path);
  if (!route) {
    return { kind: "not-found", path };
  }
  if (route.page) {
    return { kind: "page", route, pageId: route.page };
  }
  if (route.redirect) {
    return { kind: "redirect", route, path: route.redirect };
  }
  return { kind: "noop", route };
}
