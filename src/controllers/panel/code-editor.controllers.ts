/**
 * @fileoverview Açılır/kapanır kod editör paneli (JSON + HTML)
 * @module panel/code-editor
 */
import type Editor from "../editor/editor.controllers";
import {
  applyCodeEditorContent,
  buildCodeEditorSnapshot,
  type CodeEditorFormat,
} from "../editor/code-editor.helpers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import {
  createWmCodeMirrorView,
  type WmCodeMirrorHandle,
} from "./codemirror-editor.helpers";
import { formatCodeEditorContent } from "./code-editor-format.helpers";

export const CODE_EDITOR_PANEL_CLASS = "wm-code-editor-panel" as const;
export const CODE_EDITOR_OPEN_CLASS = "is-open" as const;
export const CODE_EDITOR_CM_HOST_CLASS = "wm-code-editor-cm-host" as const;

export interface CodeEditorMountOptions {
  readonly host: HTMLElement;
  readonly editor: Editor;
}

export interface CodeEditorMountResult {
  readonly root: HTMLElement;
  isOpen(): boolean;
  isEnabled(): boolean;
  setEnabled(enabled: boolean): void;
  open(): void;
  close(): void;
  toggle(): void;
  syncFromModel(force?: boolean): void;
  destroy(): void;
}

export namespace CodeEditorController {
  export function mount(options: CodeEditorMountOptions): CodeEditorMountResult {
    const doc = options.host.ownerDocument;
    ensureWebmodulesStyles(doc);

    let isOpen = false;
    let isDirty = false;
    let isEnabled = true;
    let format: CodeEditorFormat = "html";
    let cmHandle: WmCodeMirrorHandle | undefined;
    let shortcutBound = false;

    const panel = doc.createElement("section");
    panel.className = CODE_EDITOR_PANEL_CLASS;
    panel.setAttribute("aria-label", "Kod editörü");

    const header = doc.createElement("header");
    header.className = "wm-code-editor-header";

    const title = doc.createElement("span");
    title.className = "wm-code-editor-title";
    title.textContent = "Kod Editörü";

    const tabs = doc.createElement("div");
    tabs.className = "wm-code-editor-tabs";
    tabs.setAttribute("role", "tablist");

    const jsonTab = doc.createElement("button");
    jsonTab.type = "button";
    jsonTab.className = "wm-code-editor-tab";
    jsonTab.textContent = "JSON";
    jsonTab.setAttribute("role", "tab");

    const htmlTab = doc.createElement("button");
    htmlTab.type = "button";
    htmlTab.className = "wm-code-editor-tab is-active";
    htmlTab.textContent = "HTML";
    htmlTab.setAttribute("role", "tab");

    const actions = doc.createElement("div");
    actions.className = "wm-code-editor-actions";

    const formatBtn = doc.createElement("button");
    formatBtn.type = "button";
    formatBtn.className = "wm-code-editor-format";
    formatBtn.textContent = "Formatla";
    formatBtn.title = "Kodu otomatik girintile (Shift+Alt+F)";

    const applyBtn = doc.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "wm-code-editor-apply";
    applyBtn.textContent = "Uygula";
    applyBtn.title = "Ctrl+Enter";

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "wm-code-editor-close";
    closeBtn.title = "Kapat";
    closeBtn.setAttribute("aria-label", "Kod editörünü kapat");
    closeBtn.textContent = "×";

    const body = doc.createElement("div");
    body.className = "wm-code-editor-body";

    const contextLabel = doc.createElement("div");
    contextLabel.className = "wm-code-editor-context";

    const cmHost = doc.createElement("div");
    cmHost.className = CODE_EDITOR_CM_HOST_CLASS;

    const errorEl = doc.createElement("p");
    errorEl.className = "wm-code-editor-error";
    errorEl.hidden = true;

    tabs.append(jsonTab, htmlTab);
    actions.append(formatBtn, applyBtn, closeBtn);
    header.append(title, tabs, actions);
    body.append(contextLabel, cmHost, errorEl);
    panel.append(header, body);
    options.host.appendChild(panel);

    const showError = (message?: string) => {
      if (!message) {
        errorEl.hidden = true;
        errorEl.textContent = "";
        return;
      }
      errorEl.hidden = false;
      errorEl.textContent = message;
    };

    const formatDocument = () => {
      const cm = ensureCodeMirror();
      const result = formatCodeEditorContent(cm.getDoc(), format);
      if (!result.ok) {
        showError(result.error);
        return;
      }
      cm.setDoc(result.content);
      isDirty = true;
      showError();
      cm.focus();
    };

    const ensureCodeMirror = (): WmCodeMirrorHandle => {
      if (!cmHandle) {
        cmHandle = createWmCodeMirrorView({
          parent: cmHost,
          language: format,
          onChange: () => {
            isDirty = true;
            showError();
          },
          onFormat: formatDocument,
        });
      }
      if (!shortcutBound) {
        cmHandle.view.dom.addEventListener("keydown", (event: KeyboardEvent) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            apply();
          }
        });
        shortcutBound = true;
      }
      return cmHandle;
    };

    const syncFromModel = (force = false) => {
      if (isDirty && !force) return;
      const snapshot = buildCodeEditorSnapshot(options.editor, format);
      const cm = ensureCodeMirror();

      if (!snapshot) {
        contextLabel.textContent = "Düzenlenecek içerik yok";
        cm.setDoc("");
        cm.setReadOnly(true);
        applyBtn.disabled = true;
        formatBtn.disabled = true;
        return;
      }

      contextLabel.textContent = snapshot.label;
      cm.setReadOnly(false);
      applyBtn.disabled = false;
      formatBtn.disabled = false;
      cm.setDoc(snapshot.content);
      isDirty = false;
      showError();
    };

    const apply = () => {
      const snapshot = buildCodeEditorSnapshot(options.editor, format);
      if (!snapshot) return;

      const result = applyCodeEditorContent(
        options.editor,
        snapshot.target,
        format,
        ensureCodeMirror().getDoc(),
      );

      if (!result.ok) {
        showError(result.error);
        return;
      }

      if (result.warnings?.length) {
        console.info("[CodeEditor] Uyarılar:", result.warnings);
      }

      isDirty = false;
      showError();
      syncFromModel(true);
    };

    const setFormat = (next: CodeEditorFormat) => {
      format = next;
      jsonTab.classList.toggle("is-active", next === "json");
      htmlTab.classList.toggle("is-active", next === "html");
      jsonTab.setAttribute("aria-selected", next === "json" ? "true" : "false");
      htmlTab.setAttribute("aria-selected", next === "html" ? "true" : "false");
      if (cmHandle) {
        cmHandle.setLanguage(next);
      }
      syncFromModel(true);
    };

    const open = () => {
      if (!isEnabled) return;
      isOpen = true;
      panel.classList.add(CODE_EDITOR_OPEN_CLASS);
      syncFromModel(true);
      window.requestAnimationFrame(() => {
        ensureCodeMirror().focus();
      });
    };

    const close = () => {
      isOpen = false;
      isDirty = false;
      panel.classList.remove(CODE_EDITOR_OPEN_CLASS);
      showError();
    };

    const setEnabled = (enabled: boolean) => {
      isEnabled = enabled;
      panel.hidden = !enabled;
      if (!enabled) {
        close();
      }
    };

    const toggle = () => {
      if (!isEnabled) return;
      if (isOpen) close();
      else open();
    };

    jsonTab.addEventListener("click", () => setFormat("json"));
    htmlTab.addEventListener("click", () => setFormat("html"));
    formatBtn.addEventListener("click", formatDocument);
    applyBtn.addEventListener("click", apply);
    closeBtn.addEventListener("click", close);

    return {
      root: panel,
      isOpen: () => isOpen,
      isEnabled: () => isEnabled,
      setEnabled,
      open,
      close,
      toggle,
      syncFromModel,
      destroy() {
        cmHandle?.destroy();
        cmHandle = undefined;
        panel.remove();
      },
    };
  }
}
