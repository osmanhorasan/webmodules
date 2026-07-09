/**
 * @fileoverview Simülatör — editör host arayüzü
 * @module simulator/host
 */
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";

export interface SimulatorPageMeta {
  readonly id: ID;
  readonly name: string;
  readonly route?: string;
}

export interface SimulatorHost {
  getProject(): Readonly<ProjectSchema>;
  getCanvasViewport(): CanvasViewportPreset;
  setCanvasViewport?(preset: CanvasViewportPreset): void;
  getPageCanvasContent(pageId: ID): readonly HTMLElementTypes[];
  applyPreviewBindings(
    doc: Document,
    pageId: ID,
    container: HTMLElement,
  ): Promise<void>;
  getPages(): readonly SimulatorPageMeta[];
  getCurrentPageId(): ID | null;
  applyThemeToPreview(doc: Document, target: HTMLElement): void;
  getThemeCss(): string;
  resolvePreviewPageContent(pageId: ID): Promise<readonly HTMLElementTypes[]>;
  /** Canvas'taki canlı DOM'u önizlemeye taşı — model yeniden render yerine */
  cloneLiveCanvasToPreview?(viewport: HTMLElement, pageId: ID): boolean;
}

export interface SimulatorCloseHandle {
  close(): void;
}
