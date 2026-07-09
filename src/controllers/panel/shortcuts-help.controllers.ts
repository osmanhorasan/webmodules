/**
 * @fileoverview Klavye kısayolu yardım modalı
 * @module panel/shortcuts-help
 */
import type Editor from "../editor/editor.controllers";
import { getMessages } from "../../i18n";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

const SHORTCUTS = [
  ["Ctrl+Z", "Geri al"],
  ["Ctrl+Y / Ctrl+Shift+Z", "Yinele"],
  ["Ctrl+S", "Kaydet"],
  ["Ctrl+Shift+S", "JSON dışa aktar"],
  ["Ctrl+D", "Seçili öğeyi çoğalt"],
  ["Ctrl+C / Ctrl+V", "Kopyala / Yapıştır"],
  ["Ctrl+P", "Önizleme"],
  ["Ctrl+K", "Komut paleti"],
  ["Delete", "Seçili öğeyi sil"],
  ["Escape", "Seçimi kaldır"],
  ["?", "Bu yardım"],
] as const;

export namespace ShortcutsHelpController {
  export function open(root: HTMLElement, _editor: Editor): void {
    const doc = root.ownerDocument;
    ensureWebmodulesStyles(doc);

    const overlay = doc.createElement("div");
    overlay.className = "wm-shortcuts-overlay";

    const dialog = doc.createElement("div");
    dialog.className = "wm-shortcuts-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", getMessages().shortcuts.title);

    const title = doc.createElement("h2");
    title.className = "wm-shortcuts-title";
    title.textContent = getMessages().shortcuts.title;

    const table = doc.createElement("div");
    table.className = "wm-shortcuts-table";

    for (const [keys, desc] of SHORTCUTS) {
      const row = doc.createElement("div");
      row.className = "wm-shortcuts-row";
      row.innerHTML = `<kbd>${keys}</kbd><span>${desc}</span>`;
      table.appendChild(row);
    }

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "wm-empty-state-btn wm-empty-state-btn-primary";
    closeBtn.textContent = "Kapat";

    const close = () => overlay.remove();
    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });

    dialog.append(title, table, closeBtn);
    overlay.appendChild(dialog);
    root.appendChild(overlay);
    closeBtn.focus();
  }
}
