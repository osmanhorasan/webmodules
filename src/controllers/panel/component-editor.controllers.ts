/**
 * @fileoverview Component tasarım modu overlay
 * @module panel/component-editor
 */
import type { ID } from "../../modules/common/index";
import type Editor from "../editor/editor.controllers";
import { RenderControllers } from "../render/render.controllers";

export const COMPONENT_EDITOR_OVERLAY_CLASS = "wm-component-editor-overlay" as const;

const CSS = `
.${COMPONENT_EDITOR_OVERLAY_CLASS} {
  position: absolute;
  inset: 0;
  z-index: 55;
  display: flex;
  flex-direction: column;
  background: var(--color-background, #fff);
  border: 1px solid var(--color-border, #ddd);
}
.wm-component-editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--color-border, #e5e5e5);
}
.wm-component-editor-canvas {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 1rem;
}
`;

export interface ComponentEditorMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly componentId: ID;
  readonly onClose: () => void;
}

export interface ComponentEditorMountResult {
  destroy(): void;
}

export namespace ComponentEditorController {
  export function mount(options: ComponentEditorMountOptions): ComponentEditorMountResult {
    const component = options.editor
      .getProject()
      .components?.find((c) => c.id === options.componentId);
    if (!component) {
      options.onClose();
      return { destroy: () => undefined };
    }

    const doc = options.container.ownerDocument;
    if (!doc.getElementById("wm-component-editor-styles")) {
      const style = doc.createElement("style");
      style.id = "wm-component-editor-styles";
      style.textContent = CSS;
      doc.head.appendChild(style);
    }

    const overlay = doc.createElement("div");
    overlay.className = COMPONENT_EDITOR_OVERLAY_CLASS;

    const header = doc.createElement("div");
    header.className = "wm-component-editor-header";
    header.innerHTML = `<strong>Component: ${component.name}</strong>`;

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "Kapat";
    closeBtn.addEventListener("click", options.onClose);
    header.appendChild(closeBtn);

    const canvas = doc.createElement("div");
    canvas.className = "wm-component-editor-canvas";

    const result = RenderControllers.renderElement(component.element);
    canvas.innerHTML = result.output;

    overlay.append(header, canvas);
    options.container.style.position = "relative";
    options.container.appendChild(overlay);

    return {
      destroy() {
        overlay.remove();
      },
    };
  }
}
