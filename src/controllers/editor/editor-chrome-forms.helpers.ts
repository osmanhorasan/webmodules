/**
 * @fileoverview Chrome modal form değerlerinden proje varlıkları
 * @module editor/chrome-forms
 */
import type { ID, Path } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { Component } from "../../modules/component/index";
import type { ElementCategory } from "../../modules/element/index";
import type { Layout } from "../../modules/layout/index";
import type { Navigation, NavigationItem } from "../../modules/navigation/index";
import type { Page } from "../../modules/page/index";
import type { Route } from "../../modules/route/index";
import { ComponentControllers } from "../component/component.controllers";
import { resolveComponentGroupChoice } from "../../modules/component/component-group.helpers";
import {
  resolveLayoutGroupChoice,
} from "../../modules/layout/layout-group.helpers";
import { NavigationControllers } from "../navigation/navigation.controllers";
import { createLayoutFromTemplate } from "../panel/layout-editor.controllers";
import { RouteControllers } from "../route/route.controllers";

export function mergePagePropertyUpdates(
  page: Page,
  updates: Partial<Page>,
): Partial<Page> {
  return {
    ...updates,
    ...(updates.meta ? { meta: { ...page.meta, ...updates.meta } } : {}),
    ...(updates.seo ? { seo: { ...page.seo, ...updates.seo } } : {}),
  };
}

export function buildLayoutFromCreateForm(
  values: Record<string, unknown>,
  id: ID,
  existingGroups: readonly string[],
): Layout {
  const layout = createLayoutFromTemplate(
    String(values.template ?? "blank"),
    id,
    String(values.name ?? "Yeni Layout"),
  );
  return {
    ...layout,
    description: values.description
      ? String(values.description)
      : layout.description,
    category: (values.category as ElementCategory) ?? "layout",
    group: resolveLayoutGroupChoice(values.group, existingGroups),
  };
}

export function parseRouteCreateForm(
  values: Record<string, unknown>,
  id: ID,
): Route {
  return RouteControllers.create(
    id,
    String(values.path ?? "/") as Path,
    String(values.name ?? "Route"),
    {
      page: values.pageId ? (String(values.pageId) as ID) : undefined,
      layout: values.layoutId ? (String(values.layoutId) as ID) : undefined,
      redirect: values.redirect ? (String(values.redirect) as Path) : undefined,
      meta: values.metaTitle ? { title: String(values.metaTitle) } : undefined,
    },
  );
}

export function parseRouteEditForm(
  values: Record<string, unknown>,
  route: Route,
): Partial<Route> {
  return {
    name: String(values.name ?? route.name),
    path: String(values.path ?? route.path) as Path,
    page: values.pageId ? (String(values.pageId) as ID) : undefined,
    layout: values.layoutId ? (String(values.layoutId) as ID) : undefined,
    redirect: values.redirect ? (String(values.redirect) as Path) : undefined,
    meta: { ...route.meta, title: String(values.metaTitle ?? "") },
  };
}

export function parseNavigationCreateForm(
  values: Record<string, unknown>,
  id: ID,
): Navigation {
  return NavigationControllers.create(
    id,
    String(values.name ?? "Menü"),
    values.type as Navigation["type"],
    [],
  );
}

export function parseNavItemCreateForm(
  values: Record<string, unknown>,
  id: ID,
): NavigationItem {
  return NavigationControllers.createItem(id, String(values.label ?? "Öğe"), {
    route: values.route ? (String(values.route) as Path) : undefined,
    url: values.url ? String(values.url) : undefined,
    icon: values.icon ? String(values.icon) : undefined,
    visible: Boolean(values.visible),
  });
}

export function parseAssetEditForm(
  values: Record<string, unknown>,
  asset: Asset,
): Pick<Asset, "name" | "type" | "metadata"> {
  return {
    name: String(values.name ?? asset.name),
    type: values.type as Asset["type"],
    metadata: {
      ...asset.metadata,
      alt: String(values.alt ?? ""),
      description: String(values.description ?? ""),
    },
  };
}

export function parseComponentCreateForm(
  values: Record<string, unknown>,
  id: ID,
  existingGroups: readonly string[],
): Component {
  const name = String(values.name ?? "Component");
  return ComponentControllers.create(
    id,
    name,
    {
      tag: "div",
      content: name,
      attributes: { class: "p-4 border rounded" },
    },
    {
      category: values.category as Component["category"],
      group: resolveComponentGroupChoice(values.group, existingGroups),
    },
  );
}

export type ApiHttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export function parseApiEndpointCreateForm(
  values: Record<string, unknown>,
  fallback?: { name?: string; path?: string; method?: string },
): { name: string; path: string; method: ApiHttpMethod } {
  const name =
    String(values.name ?? "").trim() || fallback?.name || "Yeni Endpoint";
  const rawPath =
    String(values.path ?? "").trim() || fallback?.path || "/";
  const method = String(
    values.method ?? fallback?.method ?? "GET",
  ).toUpperCase() as ApiHttpMethod;
  return {
    name,
    path: rawPath.startsWith("/") ? rawPath : `/${rawPath}`,
    method,
  };
}
