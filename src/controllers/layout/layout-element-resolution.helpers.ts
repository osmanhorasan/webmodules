/**
 * @fileoverview Sayfa içeriği vs layout yapısında element arama
 * @module layout/element-resolution
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type { Page } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { findElementInTree } from "../editor/element-tree";
import { resolvePageLayoutId } from "./layout-compose.helpers";

export type EditableElementSource = "page" | "layout";

export interface LocatedEditableElement {
  readonly element: HTMLElementTypes;
  readonly source: EditableElementSource;
  readonly pageId: ID;
  readonly layoutId?: ID;
}

export function getResolvedLayout(
  page: Page,
  project: ProjectSchema,
): Layout | undefined {
  const layoutId = resolvePageLayoutId(page, project);
  if (!layoutId) return undefined;
  return project.layouts?.find((layout) => layout.id === layoutId);
}

export function findEditableElement(
  project: ProjectSchema,
  page: Page,
  elementId: string,
): LocatedEditableElement | null {
  const inPage = findElementInTree(page.content ?? [], elementId);
  if (inPage) {
    return {
      element: inPage.element,
      source: "page",
      pageId: page.id,
    };
  }

  const layout = getResolvedLayout(page, project);
  if (!layout) return null;

  const inLayout = findElementInTree([layout.structure], elementId);
  if (!inLayout) return null;

  return {
    element: inLayout.element,
    source: "layout",
    pageId: page.id,
    layoutId: layout.id,
  };
}

export function isLayoutStructureElement(
  project: ProjectSchema,
  page: Page,
  elementId: string,
): boolean {
  return findEditableElement(project, page, elementId)?.source === "layout";
}
