/**
 * @fileoverview Simülatör önizleme host fabrikası
 * @module editor/preview-host
 */
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { SimulatorHost } from "../simulator/simulator-host.types";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { ContentApiRuntimeController } from "../api/content-api-runtime.controllers";
import { buildCanvasContentForPage } from "../layout/layout-compose.helpers";
import { ThemeRuntimeController } from "../theme/theme-runtime.controllers";
import type { Theme } from "../../modules/theme/index";

export interface PreviewHostEditorBridge {
  exportProject(): ProjectSchema;
  getCanvasViewport(): CanvasViewportPreset;
  setCanvasViewport(preset: CanvasViewportPreset): void;
  getPageCanvasContent(pageId: ID): readonly HTMLElementTypes[];
  applyLivePreviewDataBindings(
    doc: Document,
    pageId: ID,
    container: HTMLElement,
    editorPreview: boolean,
    project: ProjectSchema,
  ): Promise<void>;
  getTheme(): Theme | undefined;
  getThemes(): readonly Theme[];
  exportThemeCss(): string;
  getCurrentPageId(): ID | null;
  getPagesMeta(): readonly { id: ID; name: string; route?: string }[];
}

/**
 * Önizleme tek kaynağı: resolveLivePreviewProject → buildCanvasContentForPage
 */
export function createSimulatorHost(
  bridge: PreviewHostEditorBridge,
): { host: SimulatorHost; clearPreviewProject: () => void } {
  let previewBindingProject: ProjectSchema | undefined;

  const host: SimulatorHost = {
    getProject: () => previewBindingProject ?? bridge.exportProject(),
    getCanvasViewport: () => bridge.getCanvasViewport(),
    setCanvasViewport: (preset) => bridge.setCanvasViewport(preset),
    getPageCanvasContent: (id) => bridge.getPageCanvasContent(id),
    applyPreviewBindings: (doc, id, container) =>
      bridge.applyLivePreviewDataBindings(
        doc,
        id,
        container,
        false,
        previewBindingProject ?? bridge.exportProject(),
      ),
    getPages: () => bridge.getPagesMeta(),
    getCurrentPageId: () => bridge.getCurrentPageId(),
    applyThemeToPreview: (doc, target) => {
      const theme = bridge.getTheme();
      if (!theme) return;
      ThemeRuntimeController.applyThemeToTargets(
        doc,
        [target],
        theme,
        bridge.getThemes(),
      );
    },
    getThemeCss: () => bridge.exportThemeCss(),
    resolvePreviewPageContent: async (pageId) => {
      let project = bridge.exportProject();
      project = await ContentApiRuntimeController.resolveLivePreviewProject(
        project,
        bridge.getTheme(),
      );
      previewBindingProject = project;
      const page = project.pages?.find((entry) => entry.id === pageId);
      if (!page) return [];
      return buildCanvasContentForPage(page, project);
    },
  };

  return {
    host,
    clearPreviewProject: () => {
      previewBindingProject = undefined;
    },
  };
}
