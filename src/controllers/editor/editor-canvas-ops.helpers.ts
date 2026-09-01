/**
 * @fileoverview Canvas seçim ve import sonrası render kararları
 */
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { findElementInComponent } from "../component/component-edit.helpers";
import { getLayoutFromProject, findElementInLayout } from "../layout/layout-edit.helpers";
import { findEditableElement } from "../layout/layout-element-resolution.helpers";

export type SelectElementResolution =
  | { action: "clear" }
  | { action: "noop" }
  | {
      action: "select";
      elementId: string;
      element: HTMLElementTypes;
      payload: Record<string, unknown>;
    };

export function resolveSelectElement(params: {
  elementId: string | null;
  project: ProjectSchema;
  componentEditMode?: ID;
  layoutEditMode?: ID;
  currentPage?: ID;
}): SelectElementResolution {
  const { elementId, project } = params;
  if (!elementId) {
    return { action: "clear" };
  }

  if (params.componentEditMode) {
    const component = project.components?.find(
      (entry) => entry.id === params.componentEditMode,
    );
    if (!component) return { action: "noop" };
    const found = findElementInComponent(component, elementId);
    if (!found) return { action: "clear" };
    return {
      action: "select",
      elementId,
      element: found.element,
      payload: {
        elementId,
        element: found.element,
        componentId: params.componentEditMode,
        source: "component",
      },
    };
  }

  if (params.layoutEditMode) {
    const layout = getLayoutFromProject(project, params.layoutEditMode);
    const found = findElementInLayout(layout, elementId);
    if (!found) return { action: "clear" };
    return {
      action: "select",
      elementId,
      element: found.element,
      payload: {
        elementId,
        element: found.element,
        layoutId: params.layoutEditMode,
        source: "layout",
      },
    };
  }

  const pageId = params.currentPage;
  if (!pageId) return { action: "noop" };
  const page = project.pages?.find((entry) => entry.id === pageId);
  if (!page) {
    throw new Error(`Sayfa bulunamadı: ${pageId}`);
  }
  const located = findEditableElement(project, page, elementId);
  if (!located) return { action: "clear" };
  return {
    action: "select",
    elementId,
    element: located.element,
    payload: {
      elementId,
      element: located.element,
      pageId,
      source: located.source,
      layoutId: located.layoutId,
    },
  };
}

export function resolveSelectedElementModel(params: {
  elementId: string | undefined;
  project: ProjectSchema;
  componentEditMode?: ID;
  layoutEditMode?: ID;
  currentPage?: ID;
}): HTMLElementTypes | null {
  const elementId = params.elementId;
  if (!elementId) return null;

  if (params.componentEditMode) {
    const component = params.project.components?.find(
      (entry) => entry.id === params.componentEditMode,
    );
    if (!component) return null;
    return findElementInComponent(component, elementId)?.element ?? null;
  }

  if (params.layoutEditMode) {
    const layout = params.project.layouts?.find(
      (entry) => entry.id === params.layoutEditMode,
    );
    if (!layout) return null;
    return findElementInLayout(layout, elementId)?.element ?? null;
  }

  if (!params.currentPage) return null;
  const page = params.project.pages?.find((entry) => entry.id === params.currentPage);
  if (!page) {
    throw new Error(`Sayfa bulunamadı: ${params.currentPage}`);
  }
  return findEditableElement(params.project, page, elementId)?.element ?? null;
}

/** Import sonrası ilk sayfayı mı çizelim, mevcut canvas'ı mı yenileyelim */
export function resolveCanvasAfterProjectImport(
  pages: readonly { id: ID }[],
  currentPage?: ID,
): { renderFirstPageId?: ID; refreshCurrent: boolean } {
  const currentExists = pages.some((page) => page.id === currentPage);
  if (!currentExists && pages.length > 0) {
    return { renderFirstPageId: pages[0]!.id, refreshCurrent: false };
  }
  return { refreshCurrent: true };
}

export function shouldExitExclusiveEditBeforePageRender(params: {
  componentEditMode?: ID;
  layoutEditMode?: ID;
}): { exitComponent: boolean; exitLayout: boolean } {
  return {
    exitComponent: Boolean(params.componentEditMode),
    exitLayout: Boolean(params.layoutEditMode),
  };
}
