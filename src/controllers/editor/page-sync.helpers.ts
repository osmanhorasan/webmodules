/**
 * @fileoverview Sayfa ↔ route ↔ navigation otomatik senkronu
 * @module editor/page-sync
 */
import type { ID } from "../../modules/common/index";
import type { Navigation } from "../../modules/navigation/index";
import type { Page } from "../../modules/page/index";
import type { Route } from "../../modules/route/index";
import { NavigationControllers } from "../navigation/navigation.controllers";
import type Editor from "./editor.controllers";

function isPageSyncEnabled(editor: Editor): boolean {
  return editor.isPageSyncEnabled();
}

function getPage(editor: Editor, pageId: ID): Page | undefined {
  return editor.getProject().pages?.find((page) => page.id === pageId);
}

export function navigationItemIdForPage(pageId: ID): ID {
  return `nav-item-${pageId}` as ID;
}

function ensureDefaultNavigation(editor: Editor): Navigation {
  const project = editor.getProject();
  const existing =
    project.navigations?.find((nav) => nav.type === "header") ??
    project.navigations?.[0];

  if (existing) return existing;

  const created = NavigationControllers.create(
    "nav-header" as ID,
    "Ana Menü",
    "header",
    [],
  );
  editor.addNavigation(created);
  return editor.getProject().navigations!.find((nav) => nav.id === created.id)!;
}

/** Aynı path başka sayfa/rotadaysa benzersiz path üret */
export function uniquifyPageRoutePath(
  desired: string,
  pages: readonly Page[],
  routes: readonly Route[],
  pageId?: ID,
): Route["path"] {
  let normalized = (desired.trim() || "/") as string;
  const taken = new Set<string>();
  for (const page of pages) {
    if (pageId && page.id === pageId) continue;
    if (page.route) taken.add(page.route);
  }
  for (const route of routes) {
    if (pageId && route.page === pageId) continue;
    taken.add(route.path);
  }

  if (!taken.has(normalized)) {
    return normalized as Route["path"];
  }

  const base = normalized === "/" ? "/page" : normalized.replace(/\/+$/, "");
  let index = 2;
  while (taken.has(`${base}-${index}`)) {
    index += 1;
  }
  return `${base}-${index}` as Route["path"];
}

/** Sayfa için route kaydı oluşturur veya günceller */
export function syncRouteWithPage(
  editor: Editor,
  pageId: ID,
  routePath: string,
  syncWithPages = true,
): void {
  if (!syncWithPages || !isPageSyncEnabled(editor)) return;

  const page = getPage(editor, pageId);
  if (!page) return;

  const project = editor.getProject();
  const routes = project.routes ?? [];
  const path = uniquifyPageRoutePath(
    routePath || page.route || "/",
    project.pages ?? [],
    routes,
    pageId,
  );
  const existing = routes.find((route) => route.page === pageId);
  const layout = page.layout ?? project.config?.defaultLayout;
  const routeName = page.title || page.name;

  if (existing) {
    editor.updateRoute(existing.id, {
      path,
      page: pageId,
      name: routeName,
      ...(layout ? { layout } : {}),
    });
  } else {
    editor.addRoute({
      id: `route-${pageId}` as ID,
      path,
      name: routeName,
      page: pageId,
      ...(layout ? { layout } : {}),
    });
  }

  if (page.route !== path) {
    editor.patchPageRoute(pageId, path);
  }
}

/** Sayfa için menü öğesi oluşturur veya günceller */
export function syncNavigationWithPage(editor: Editor, pageId: ID): void {
  if (!isPageSyncEnabled(editor)) return;

  const page = getPage(editor, pageId);
  if (!page?.route) return;

  const navigation = ensureDefaultNavigation(editor);
  const itemId = navigationItemIdForPage(pageId);
  const items = [...navigation.items];
  const index = items.findIndex((item) => item.id === itemId);

  const nextItem = NavigationControllers.createItem(itemId, page.title, {
    route: page.route,
    order: index >= 0 ? items[index]!.order : items.length,
    visible: true,
  });

  if (index >= 0) {
    items[index] = { ...items[index]!, ...nextItem, id: itemId };
  } else {
    items.push(nextItem);
  }

  editor.updateNavigation(navigation.id, { items });
}

/** Route + navigation senkronu */
export function syncPageDependents(
  editor: Editor,
  pageId: ID,
  routePath?: string,
): void {
  if (!isPageSyncEnabled(editor)) return;

  const page = getPage(editor, pageId);
  if (!page) return;

  const path = routePath ?? page.route;
  if (!path) return;

  syncRouteWithPage(editor, pageId, path, true);
  syncNavigationWithPage(editor, pageId);
}

/** Sayfa silindiğinde bağlı route ve menü öğesini kaldırır */
export function removePageDependents(editor: Editor, pageId: ID): void {
  if (!isPageSyncEnabled(editor)) return;

  const project = editor.getProject();
  const itemId = navigationItemIdForPage(pageId);

  const route = project.routes?.find((entry) => entry.page === pageId);
  if (route) {
    editor.removeRoute(route.id);
  }

  for (const navigation of project.navigations ?? []) {
    const items = navigation.items.filter((item) => item.id !== itemId);
    if (items.length === navigation.items.length) continue;
    editor.updateNavigation(navigation.id, { items });
  }
}

/** Mevcut tüm sayfalar için eksik route / menü kayıtlarını tamamlar */
export function syncAllPagesDependents(editor: Editor): void {
  if (!isPageSyncEnabled(editor)) return;

  for (const page of editor.getProject().pages ?? []) {
    syncPageDependents(editor, page.id);
  }
}
