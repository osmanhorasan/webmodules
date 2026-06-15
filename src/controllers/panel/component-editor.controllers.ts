/**
 * @fileoverview Component tasarım modu — editör enterComponentEditMode kullanır
 * @module panel/component-editor
 * @deprecated Doğrudan Editor.enterComponentEditMode kullanın
 */
import type { ID } from "../../modules/common/index";
import type Editor from "../editor/editor.controllers";

export const COMPONENT_EDITOR_OVERLAY_CLASS = "wm-component-editor-overlay" as const;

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
    options.editor.enterComponentEditMode(options.componentId);

    return {
      destroy() {
        if (options.editor.getState().componentEditMode === options.componentId) {
          options.editor.exitComponentEditMode();
        }
        options.onClose();
      },
    };
  }
}
