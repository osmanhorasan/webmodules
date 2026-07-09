/**
 * @fileoverview Element kopyala / yapıştır / çoğalt
 * @module editor/clipboard
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type Editor from "./editor.controllers";
import { BlockControllers } from "../block/block.controllers";
import { cloneElementForTemplate } from "./element-clone.helpers";
import {
  getElementId,
  insertElementRelative,
} from "./element-tree";
import { ToastController } from "../ui/toast.controllers";
import { getMessages } from "../../i18n";

let elementClipboard: HTMLElementTypes | null = null;

function newInstanceId(): ID {
  return `inst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` as ID;
}

function cloneForInsert(element: HTMLElementTypes): HTMLElementTypes {
  return BlockControllers.prepareElementForEditor(
    cloneElementForTemplate(element),
    newInstanceId(),
  );
}

function commitRelativeInsert(
  editor: Editor,
  targetId: string,
  element: HTMLElementTypes,
): boolean {
  const componentId = editor.getState().componentEditMode;
  if (componentId) {
    const component = editor.getProject().components?.find((c) => c.id === componentId);
    if (!component) return false;
    const updated = insertElementRelative(
      [component.element],
      targetId,
      element,
      "after",
    );
    if (!updated?.[0]) return false;
    editor.updateComponent(componentId, { element: updated[0] });
    editor.renderComponentCanvas(componentId);
    return true;
  }

  const pageId = editor.getState().currentPage;
  if (!pageId) return false;
  const page = editor.getProject().pages?.find((p) => p.id === pageId);
  if (!page) return false;

  const updated = insertElementRelative(
    [...(page.content ?? [])],
    targetId,
    element,
    "after",
  );
  if (!updated) return false;
  editor.updatePage(pageId, { content: updated });
  editor.renderPage(pageId);
  return true;
}

export namespace EditorClipboardController {
  export function duplicateSelected(editor: Editor): void {
    const elementId = editor.getState().selectedElement;
    const element = editor.getSelectedElement();
    if (!elementId || !element) return;

    const cloned = cloneForInsert(element);
    if (!commitRelativeInsert(editor, elementId, cloned)) return;

    const insertedId = getElementId(cloned);
    if (insertedId) editor.selectElement(insertedId);
    ToastController.success(
      editor.getCanvasContainer().ownerDocument,
      getMessages().toast.duplicated,
    );
  }

  export function copySelected(editor: Editor): void {
    const element = editor.getSelectedElement();
    if (!element) return;
    elementClipboard = cloneElementForTemplate(element);
    ToastController.info(
      editor.getCanvasContainer().ownerDocument,
      getMessages().toast.copied,
    );
  }

  export function pasteClipboard(editor: Editor): void {
    const targetId = editor.getState().selectedElement;
    if (!elementClipboard || !targetId) return;

    const cloned = cloneForInsert(elementClipboard);
    if (!commitRelativeInsert(editor, targetId, cloned)) return;

    const insertedId = getElementId(cloned);
    if (insertedId) editor.selectElement(insertedId);
    ToastController.success(
      editor.getCanvasContainer().ownerDocument,
      getMessages().toast.pasted,
    );
  }
}
