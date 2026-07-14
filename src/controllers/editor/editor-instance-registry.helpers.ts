/**
 * @fileoverview Aynı container'da tek canlı Editor örneği
 * @module editor/instance-registry
 *
 * React StrictMode / HMR'da `new Editor` tekrarlanınca eski örneği temizler.
 * Host uygulama `new Editor({ container })` + `destroy()` ile kalır — ekstra singleton gerekmez.
 */
import type Editor from "./editor.controllers";

const editorsByContainer = new WeakMap<HTMLElement, Editor>();

export function claimEditorContainer(
  container: HTMLElement,
  editor: Editor,
): void {
  const previous = editorsByContainer.get(container);
  if (previous && previous !== editor) {
    previous.destroy();
  }
  editorsByContainer.set(container, editor);
}

export function releaseEditorContainer(
  container: HTMLElement,
  editor: Editor,
): void {
  if (editorsByContainer.get(container) === editor) {
    editorsByContainer.delete(container);
  }
}
