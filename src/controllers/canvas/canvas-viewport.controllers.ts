/**
 * @fileoverview Canvas responsive viewport / breakpoint önizleme
 * @module canvas/viewport
 */
import { EDITOR_PANEL_CANVAS_CLASS } from "../panel/panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const CANVAS_VIEWPORT_STYLES_ID = "wm-canvas-viewport-styles" as const;
export const CANVAS_VIEWPORT_HOST_CLASS = "wm-canvas-viewport-host" as const;
export const CANVAS_VIEWPORT_SCROLLER_CLASS =
  "wm-canvas-viewport-scroller" as const;
export const CANVAS_VIEWPORT_FRAME_CLASS = "wm-canvas-viewport-frame" as const;
export const CANVAS_VIEWPORT_INNER_CLASS = "wm-canvas-viewport-inner" as const;

export type CanvasViewportPreset = "mobile" | "tablet" | "desktop" | "full";

export const CANVAS_VIEWPORT_WIDTHS: Readonly<
  Record<CanvasViewportPreset, number | null>
> = {
  mobile: 390,
  tablet: 768,
  desktop: 1280,
  full: null,
};


export interface CanvasViewportMountResult {
  readonly host: HTMLElement;
  readonly inner: HTMLElement;
  readonly frame: HTMLElement;
  getPreset(): CanvasViewportPreset;
  setPreset(preset: CanvasViewportPreset): void;
  destroy(): void;
}

export namespace CanvasViewportController {
  export function wrap(canvasPanel: HTMLElement): CanvasViewportMountResult {
    const doc = canvasPanel.ownerDocument;
    ensureWebmodulesStyles(doc);

    if (canvasPanel.classList.contains(CANVAS_VIEWPORT_HOST_CLASS)) {
      const existingInner = canvasPanel.querySelector(
        `.${CANVAS_VIEWPORT_INNER_CLASS}`,
      ) as HTMLElement | null;
      const existingFrame = canvasPanel.querySelector(
        `.${CANVAS_VIEWPORT_FRAME_CLASS}`,
      ) as HTMLElement | null;
      if (existingInner && existingFrame) {
        return createApi(canvasPanel, existingFrame, existingInner, "desktop");
      }
    }

    canvasPanel.classList.add(CANVAS_VIEWPORT_HOST_CLASS);
    if (canvasPanel.classList.contains(EDITOR_PANEL_CANVAS_CLASS)) {
      /* keep canvas class */
    }

    const scroller = doc.createElement("div");
    scroller.className = CANVAS_VIEWPORT_SCROLLER_CLASS;

    const frame = doc.createElement("div");
    frame.className = CANVAS_VIEWPORT_FRAME_CLASS;

    const inner = doc.createElement("div");
    inner.className = CANVAS_VIEWPORT_INNER_CLASS;

    while (canvasPanel.firstChild) {
      inner.appendChild(canvasPanel.firstChild);
    }

    frame.appendChild(inner);
    scroller.appendChild(frame);
    canvasPanel.appendChild(scroller);

    const api = createApi(canvasPanel, frame, inner, "desktop");
    api.setPreset("desktop");
    return api;
  }
}

function createApi(
  host: HTMLElement,
  frame: HTMLElement,
  inner: HTMLElement,
  initial: CanvasViewportPreset,
): CanvasViewportMountResult {
  let preset = initial;

  const apply = () => {
    const width = CANVAS_VIEWPORT_WIDTHS[preset];
    if (width === null) {
      frame.style.width = "100%";
      frame.style.maxWidth = "100%";
    } else {
      frame.style.width = `${width}px`;
      frame.style.maxWidth = `${width}px`;
    }
    frame.dataset.viewport = preset;
  };

  return {
    host,
    inner,
    frame,
    getPreset: () => preset,
    setPreset(next) {
      preset = next;
      apply();
    },
    destroy() {
      while (inner.firstChild) {
        host.appendChild(inner.firstChild);
      }
      host.querySelector(`.${CANVAS_VIEWPORT_SCROLLER_CLASS}`)?.remove();
      host.classList.remove(CANVAS_VIEWPORT_HOST_CLASS);
    },
  };
}
