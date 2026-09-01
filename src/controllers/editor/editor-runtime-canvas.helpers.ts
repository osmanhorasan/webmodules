/**
 * @fileoverview Canvas runtime CSS/script ve canlı önizleme bağları
 * @module editor/runtime-canvas
 */
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { StylesheetRuntimeController } from "../stylesheet/stylesheet-runtime.controllers";
import { ScriptRuntimeController } from "../script/script-runtime.controllers";
import { ComponentDataRuntimeController } from "../api/component-data-runtime.controllers";
import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";

export function resolveRuntimeCanvasPageContent(params: {
  project: ProjectSchema;
  pageId?: ID;
  componentId?: ID;
  buildPageContent: (pageId: ID) => HTMLElementTypes[] | undefined;
}): HTMLElementTypes[] | undefined {
  if (params.componentId) {
    const component = params.project.components?.find(
      (entry) => entry.id === params.componentId,
    );
    return component ? [component.element] : undefined;
  }
  if (!params.pageId) return undefined;
  return params.buildPageContent(params.pageId);
}

export function buildStylePanelCssCacheKey(params: {
  epoch: number;
  currentPage?: ID;
  componentEditMode?: ID;
  layoutEditMode?: ID;
}): string {
  return [
    params.epoch,
    params.currentPage ?? "",
    params.componentEditMode ?? "",
    params.layoutEditMode ?? "",
  ].join("|");
}

export function collectStylePanelCss(params: {
  project: ProjectSchema;
  pageId?: ID;
  componentId?: ID;
  layoutEditId?: ID;
  pageContent?: HTMLElementTypes[];
}): string {
  const chunks: string[] = [
    StylesheetRuntimeController.collectRuntimeCss(params.project, {
      pageId: params.pageId,
      componentId: params.componentId,
      pageContent: params.pageContent,
    }),
  ];
  if (params.layoutEditId) {
    const layout = params.project.layouts?.find((item) => item.id === params.layoutEditId);
    const layoutCss = (layout as { styles?: string } | undefined)?.styles?.trim();
    if (layoutCss) chunks.push(layoutCss);
  }
  return chunks.filter(Boolean).join("\n\n");
}

export function applyEditorRuntimeToDocument(params: {
  doc: Document;
  canvas: HTMLElement;
  project: ProjectSchema;
  pageId?: ID;
  componentId?: ID;
  pageContent?: HTMLElementTypes[];
}): void {
  StylesheetRuntimeController.applyRuntimeStyles(params.doc, params.project, {
    pageId: params.pageId,
    componentId: params.componentId,
    pageContent: params.pageContent,
    useCanvasViewportQueries: true,
    scopeToCanvas: true,
  });
  ScriptRuntimeController.applyRuntimeScripts(params.doc, params.project, {
    pageId: params.pageId,
    componentId: params.componentId,
    pageContent: params.pageContent,
  });
  void (params.componentId
    ? ComponentDataRuntimeController.applyComponentEditCanvasBindings(
        params.canvas,
        params.project,
        params.componentId,
        { editorPreview: true },
      )
    : ComponentDataRuntimeController.applyComponentDataBindings(
        params.doc,
        params.project,
        { editorPreview: true },
      ));
  void ContentApiRuntimeController.applyDataBindings(params.doc, params.project, {
    editorPreview: true,
  });
}

export async function applyEditorPreviewDataBindings(params: {
  doc: Document;
  project: ProjectSchema;
  canvasContainer?: HTMLElement;
  componentEditId?: ID;
  scopeRoot?: HTMLElement;
  editorPreview: boolean;
}): Promise<void> {
  const bindingScope = {
    scopeRoot: params.scopeRoot,
    editorPreview: params.editorPreview,
  };
  if (params.componentEditId && params.canvasContainer) {
    await ComponentDataRuntimeController.applyComponentEditCanvasBindings(
      params.canvasContainer,
      params.project,
      params.componentEditId,
    );
  } else {
    await ComponentDataRuntimeController.applyComponentDataBindings(
      params.doc,
      params.project,
      bindingScope,
    );
  }
  await ContentApiRuntimeController.applyDataBindings(
    params.doc,
    params.project,
    bindingScope,
  );
}
