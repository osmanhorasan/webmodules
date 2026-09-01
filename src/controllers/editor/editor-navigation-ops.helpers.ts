/**
 * @fileoverview Navigation koleksiyon CRUD ve HTML element üretimi
 * @module editor/navigation-ops
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Navigation, NavigationItem } from "../../modules/navigation/index";
import type { ProjectSchema } from "../../modules/project/index";
import {
  moveNavigationItem,
  type NavInsertPosition,
} from "../navigation/nav-tree.helpers";
import { removeCollectionItem, updateCollectionItem } from "./editor-collection.helpers";

export function getNavigationFromProject(
  project: ProjectSchema,
  navigationId: ID,
): Navigation {
  const navigation = project.navigations?.find((entry) => entry.id === navigationId);
  if (!navigation) {
    throw new Error(`Navigation bulunamadı: ${navigationId}`);
  }
  return navigation;
}

export function applyAddNavigation(
  project: ProjectSchema,
  navigation: Navigation,
): ProjectSchema {
  return {
    ...project,
    navigations: [...(project.navigations || []), navigation],
  };
}

export function applyUpdateNavigation(
  project: ProjectSchema,
  navigationId: ID,
  updates: Partial<Navigation>,
): { project: ProjectSchema; updated: Navigation } {
  const { items, updated } = updateCollectionItem(
    project.navigations,
    navigationId,
    (navigation) => ({
      ...navigation,
      ...updates,
      id: navigationId,
    }),
    `Navigation bulunamadı: ${navigationId}`,
  );
  return { project: { ...project, navigations: items }, updated };
}

export function applyRemoveNavigation(
  project: ProjectSchema,
  navigationId: ID,
): ProjectSchema {
  const { items } = removeCollectionItem(
    project.navigations,
    navigationId,
    `Navigation bulunamadı: ${navigationId}`,
  );
  return { ...project, navigations: items };
}

export function applyReorderNavigationItem(
  project: ProjectSchema,
  navigationId: ID,
  sourceId: ID,
  targetId: ID,
  position: NavInsertPosition,
): ProjectSchema | null {
  const navigation = getNavigationFromProject(project, navigationId);
  const items = moveNavigationItem(navigation.items, sourceId, targetId, position);
  if (!items) return null;
  return applyUpdateNavigation(project, navigationId, { items }).project;
}

export function createNavigationElement(navigation: Navigation): HTMLElementTypes {
  const navTag =
    navigation.type === "header"
      ? "header"
      : navigation.type === "footer"
        ? "footer"
        : navigation.type === "sidebar"
          ? "aside"
          : "nav";

  const items = navigation.items.map((item) => createNavigationItemElement(item));

  return {
    tag: navTag,
    innerHTML: "",
    attributes: {
      id: `nav-${navigation.id}`,
      class: `navigation navigation-${navigation.type}`,
      "data-navigation-id": navigation.id,
    },
    children: items,
  } as HTMLElementTypes;
}

export function createNavigationItemElement(item: NavigationItem): HTMLElementTypes {
  const link = item.route || item.url || "#";
  const children = item.children
    ? item.children.map((child) => createNavigationItemElement(child))
    : undefined;

  return {
    tag: "a",
    innerHTML: "",
    attributes: {
      href: link,
      "data-item-id": item.id,
      class: "nav-item",
    },
    content: item.label,
    children,
  } as HTMLElementTypes;
}
