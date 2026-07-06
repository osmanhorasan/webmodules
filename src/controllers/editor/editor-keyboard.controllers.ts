/**
 * @fileoverview Editör klavye kısayolları
 * @module editor/keyboard
 */
import type Editor from "./editor.controllers";
import { CommandPaletteController } from "../panel/command-palette.controllers";
import { ShortcutsHelpController } from "../panel/shortcuts-help.controllers";

export interface EditorKeyboardMountResult {
  destroy(): void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export namespace EditorKeyboardController {
  export function mount(
    root: HTMLElement,
    editor: Editor,
  ): EditorKeyboardMountResult {
    const doc = root.ownerDocument;

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      const mod = event.ctrlKey || event.metaKey;

      if (event.key === "?" && !mod) {
        event.preventDefault();
        ShortcutsHelpController.open(root, editor);
        return;
      }

      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        CommandPaletteController.open(root, editor);
        return;
      }

      if (mod && event.key.toLowerCase() === "d") {
        event.preventDefault();
        editor.duplicateSelectedElement();
        return;
      }

      if (mod && event.key.toLowerCase() === "c") {
        event.preventDefault();
        editor.copySelectedElement();
        return;
      }

      if (mod && event.key.toLowerCase() === "v") {
        event.preventDefault();
        editor.pasteClipboardElement();
        return;
      }

      if (mod && event.key.toLowerCase() === "p") {
        event.preventDefault();
        editor.openPreviewOverlayPublic();
      }
    };

    doc.addEventListener("keydown", onKeyDown);

    return {
      destroy() {
        doc.removeEventListener("keydown", onKeyDown);
      },
    };
  }
}
