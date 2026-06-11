/**
 * @fileoverview Canvas responsive viewport / breakpoint önizleme
 * @module canvas/viewport
 */
import { EDITOR_PANEL_CANVAS_CLASS } from "../panel/panel.shell";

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

const CSS = `
.${CANVAS_VIEWPORT_HOST_CLASS} {
  display: flex !important;
  flex-direction: column !important;
  flex: 1 1 0 !important;
  min-height: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}
.${CANVAS_VIEWPORT_SCROLLER_CLASS} {
  flex: 1 1 0;
  min-height: 0;
  overflow: auto;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 1rem;
  background: color-mix(in srgb, var(--color-surface, #f0f0f0) 80%, var(--color-border, #ddd) 20%);
  box-sizing: border-box;
}
.${CANVAS_VIEWPORT_FRAME_CLASS} {
  position: relative;
  width: 100%;
  max-width: 100%;
  min-height: 12rem;
  background: var(--color-background, #fff);
  border: 1px solid var(--color-border, #ddd);
  border-radius: 8px;
  box-shadow: 0 4px 24px color-mix(in srgb, var(--color-text, #000) 8%, transparent);
  transition: width 0.2s ease, max-width 0.2s ease;
  box-sizing: border-box;
  flex-shrink: 0;
}
.${CANVAS_VIEWPORT_INNER_CLASS} {
  min-height: 8rem;
  padding: 10px;
  box-sizing: border-box;
}
`;

function ensureStyles(doc: Document): void {
  if (doc.getElementById(CANVAS_VIEWPORT_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = CANVAS_VIEWPORT_STYLES_ID;
  style.textContent = CSS;
  doc.head.appendChild(style);
}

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
    ensureStyles(doc);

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
