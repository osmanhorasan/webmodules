/**
 * @fileoverview Element ekleme / güncelleme / silme planı (ağaç dönüşümü)
 */
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import {
  insertElementInside,
  updateElementInTree,
  removeElementFromTree,
  findElementInTree,
} from "./element-tree";
import { getComponentOrThrow, findElementInComponent } from "../component/component-edit.helpers";
import { getLayoutFromProject, findElementInLayout } from "../layout/layout-edit.helpers";
import {
  insertIntoPageContentSlot,
  isLayoutContentSlotTarget,
  resolvePageLayoutId,
} from "../layout/layout-compose.helpers";
import { ElementSchemaController } from "../html/element-schema.controllers";

export type InsertElementAtPlan =
  | {
      kind: "component";
      componentId: ID;
      root: HTMLElementTypes;
      created: HTMLElementTypes;
    }
  | {
      kind: "layout";
      layoutId: ID;
      structure: HTMLElementTypes;
      created: HTMLElementTypes;
    }
  | {
      kind: "page";
      pageId: ID;
      content: HTMLElementTypes[];
      created: HTMLElementTypes;
    }
  | {
      kind: "page-slot";
      pageId: ID;
      content: HTMLElementTypes[];
      created: HTMLElementTypes;
    }
  | {
      kind: "layout-from-page";
      layoutId: ID;
      pageId: ID;
      structure: HTMLElementTypes;
      created: HTMLElementTypes;
    }
  | { kind: "component-fallback"; componentId: ID; element: HTMLElementTypes }
  | { kind: "layout-fallback"; layoutId: ID; element: HTMLElementTypes }
  | { kind: "append"; pageId: ID; element: HTMLElementTypes };

export function planInsertElementAt(params: {
  project: ProjectSchema;
  componentEditMode?: ID;
  layoutEditMode?: ID;
  currentPage?: ID;
  targetElementId: ID;
  element: HTMLElementTypes;
  pageId?: ID;
}): InsertElementAtPlan {
  const { project, targetElementId, element } = params;

  if (params.componentEditMode) {
    const component = getComponentOrThrow(project, params.componentEditMode);
    const updatedRoot = insertElementInside(
      [component.element],
      targetElementId,
      element,
    );
    if (updatedRoot) {
      return {
        kind: "component",
        componentId: params.componentEditMode,
        root: updatedRoot[0]!,
        created: element,
      };
    }
    return {
      kind: "component-fallback",
      componentId: params.componentEditMode,
      element,
    };
  }

  if (params.layoutEditMode) {
    const layout = getLayoutFromProject(project, params.layoutEditMode);
    const updatedRoot = insertElementInside(
      [layout.structure],
      targetElementId,
      element,
    );
    if (updatedRoot) {
      return {
        kind: "layout",
        layoutId: params.layoutEditMode,
        structure: updatedRoot[0]!,
        created: element,
      };
    }
    return {
      kind: "layout-fallback",
      layoutId: params.layoutEditMode,
      element,
    };
  }

  const pageId = params.pageId ?? params.currentPage;
  if (!pageId) {
    throw new Error("Aktif sayfa bulunamadı");
  }
  const page = project.pages?.find((entry) => entry.id === pageId);
  if (!page) {
    throw new Error(`Sayfa bulunamadı: ${pageId}`);
  }

  const updatedContent = insertElementInside(
    [...(page.content || [])],
    targetElementId,
    element,
  );
  if (updatedContent) {
    return { kind: "page", pageId, content: updatedContent, created: element };
  }

  const layoutId = resolvePageLayoutId(page, project);
  const layout = layoutId
    ? project.layouts?.find((item) => item.id === layoutId)
    : undefined;

  if (layout && layoutId) {
    if (isLayoutContentSlotTarget(layout, layoutId, targetElementId)) {
      return {
        kind: "page-slot",
        pageId,
        content: insertIntoPageContentSlot(page.content ?? [], element),
        created: element,
      };
    }
    const updatedStructure = insertElementInside(
      [layout.structure],
      targetElementId,
      element,
    );
    if (updatedStructure) {
      return {
        kind: "layout-from-page",
        layoutId,
        pageId,
        structure: updatedStructure[0]!,
        created: element,
      };
    }
  }

  return { kind: "append", pageId, element };
}

export type PatchElementPlan =
  | {
      kind: "component";
      componentId: ID;
      root: HTMLElementTypes;
      found?: HTMLElementTypes;
    }
  | {
      kind: "layout";
      layoutId: ID;
      structure: HTMLElementTypes;
      found?: HTMLElementTypes;
    }
  | {
      kind: "page";
      pageId: ID;
      content: HTMLElementTypes[];
      found?: HTMLElementTypes;
    }
  | {
      kind: "layout-from-page";
      layoutId: ID;
      pageId: ID;
      structure: HTMLElementTypes;
      found?: HTMLElementTypes;
    };

export function planPatchElement(params: {
  project: ProjectSchema;
  elementId: string;
  updates: Partial<HTMLElementTypes>;
  componentEditMode?: ID;
  layoutEditMode?: ID;
  currentPage?: ID;
  pageId?: ID;
}): PatchElementPlan {
  const { project, elementId, updates } = params;
  const merge = (current: HTMLElementTypes) =>
    ElementSchemaController.mergeElementPatch(current, updates);

  if (params.componentEditMode) {
    const component = getComponentOrThrow(project, params.componentEditMode);
    const updatedRoot = updateElementInTree([component.element], elementId, merge);
    if (!updatedRoot) {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }
    const found = findElementInComponent(
      { ...component, element: updatedRoot[0]! },
      elementId,
    );
    return {
      kind: "component",
      componentId: params.componentEditMode,
      root: updatedRoot[0]!,
      found: found?.element,
    };
  }

  if (params.layoutEditMode) {
    const layout = getLayoutFromProject(project, params.layoutEditMode);
    const updatedStructure = updateElementInTree(
      [layout.structure],
      elementId,
      merge,
    );
    if (!updatedStructure) {
      throw new Error(`Element bulunamadı: ${elementId}`);
    }
    const found = findElementInLayout(
      { ...layout, structure: updatedStructure[0]! },
      elementId,
    );
    return {
      kind: "layout",
      layoutId: params.layoutEditMode,
      structure: updatedStructure[0]!,
      found: found?.element,
    };
  }

  const pageId = params.pageId ?? params.currentPage;
  if (!pageId) {
    throw new Error("Aktif sayfa bulunamadı");
  }
  const page = project.pages?.find((entry) => entry.id === pageId);
  if (!page) {
    throw new Error(`Sayfa bulunamadı: ${pageId}`);
  }

  const updatedContent = updateElementInTree(
    [...(page.content || [])],
    elementId,
    merge,
  );
  if (updatedContent) {
    const found = findElementInTree(updatedContent, elementId);
    return {
      kind: "page",
      pageId,
      content: updatedContent,
      found: found?.element,
    };
  }

  const layoutId = resolvePageLayoutId(page, project);
  const layout = layoutId
    ? project.layouts?.find((item) => item.id === layoutId)
    : undefined;
  if (!layout || !layoutId) {
    throw new Error(`Element bulunamadı: ${elementId}`);
  }
  const updatedStructure = updateElementInTree(
    [layout.structure],
    elementId,
    merge,
  );
  if (!updatedStructure) {
    throw new Error(`Element bulunamadı: ${elementId}`);
  }
  const found = findElementInTree(updatedStructure, elementId);
  return {
    kind: "layout-from-page",
    layoutId,
    pageId,
    structure: updatedStructure[0]!,
    found: found?.element,
  };
}

export type RemoveElementPlan =
  | { kind: "noop" }
  | { kind: "component"; componentId: ID; root: HTMLElementTypes }
  | { kind: "layout"; layoutId: ID; structure: HTMLElementTypes }
  | { kind: "page"; pageId: ID; content: HTMLElementTypes[] }
  | { kind: "layout-from-page"; layoutId: ID; pageId: ID; structure: HTMLElementTypes };

export function planRemoveElement(params: {
  project: ProjectSchema;
  elementId: string;
  componentEditMode?: ID;
  layoutEditMode?: ID;
  currentPage?: ID;
  pageId?: ID;
  layoutRootElementId: (layoutId: ID) => ID;
}): RemoveElementPlan {
  const { project, elementId } = params;

  if (params.componentEditMode) {
    const component = getComponentOrThrow(project, params.componentEditMode);
    const updatedRoot = removeElementFromTree([component.element], elementId);
    if (!updatedRoot?.length) return { kind: "noop" };
    return {
      kind: "component",
      componentId: params.componentEditMode,
      root: updatedRoot[0]!,
    };
  }

  if (params.layoutEditMode) {
    const layout = getLayoutFromProject(project, params.layoutEditMode);
    if (elementId === params.layoutRootElementId(params.layoutEditMode)) {
      throw new Error("Layout kök öğesi silinemez");
    }
    const updatedStructure = removeElementFromTree([layout.structure], elementId);
    if (!updatedStructure?.length) return { kind: "noop" };
    return {
      kind: "layout",
      layoutId: params.layoutEditMode,
      structure: updatedStructure[0]!,
    };
  }

  const pageId = params.pageId ?? params.currentPage;
  if (!pageId) {
    throw new Error("Aktif sayfa bulunamadı");
  }
  const page = project.pages?.find((entry) => entry.id === pageId);
  if (!page) {
    throw new Error(`Sayfa bulunamadı: ${pageId}`);
  }

  const updatedContent = removeElementFromTree(
    [...(page.content || [])],
    elementId,
  );
  if (updatedContent) {
    return { kind: "page", pageId, content: updatedContent };
  }

  const layoutId = resolvePageLayoutId(page, project);
  const layout = layoutId
    ? project.layouts?.find((item) => item.id === layoutId)
    : undefined;
  if (!layout || !layoutId) {
    throw new Error(`Element bulunamadı: ${elementId}`);
  }
  if (elementId === params.layoutRootElementId(layoutId)) {
    throw new Error("Layout kök öğesi silinemez");
  }
  const updatedStructure = removeElementFromTree([layout.structure], elementId);
  if (!updatedStructure?.length) {
    throw new Error(`Element bulunamadı: ${elementId}`);
  }
  return {
    kind: "layout-from-page",
    layoutId,
    pageId,
    structure: updatedStructure[0]!,
  };
}
