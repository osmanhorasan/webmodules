/**
 * @fileoverview Proje ayarları ve simülatör önizleme overlay
 * @module editor/overlay
 */
import type { ID } from "../../modules/common/index";
import type Editor from "./editor.controllers";
import { getMessages, loadStoredLocale, type Locale } from "../../i18n";
import { ProjectSettingsController } from "../panel/project-settings.controllers";
import { EditorUiSettingsController } from "../panel/editor-ui-settings.controllers";
import { PersistenceSettingsController } from "../panel/persistence-settings.controllers";
import { ValidationResultsController } from "../panel/validation-results.controllers";
import { SimulatorController } from "../simulator/index";
import {
  createSimulatorHost,
  type PreviewHostEditorBridge,
} from "./editor-preview-host.helpers";

export function createProjectSettingsOverlayShell(
  root: HTMLElement,
  options: {
    title: string;
    closeLabel: string;
    onClose: () => void;
  },
): {
  overlay: HTMLElement;
  body: HTMLElement;
  destroy: () => void;
} {
  const doc = root.ownerDocument;
  const overlay = doc.createElement("div");
  overlay.className = "wm-settings-overlay wm-theme-scope";

  const dialog = doc.createElement("div");
  dialog.className = "wm-settings-dialog";

  const header = doc.createElement("div");
  header.className = "wm-settings-header";
  const title = doc.createElement("strong");
  title.textContent = options.title;
  const closeBtn = doc.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "wm-top-bar-btn";
  closeBtn.textContent = options.closeLabel;

  const body = doc.createElement("div");
  body.className = "wm-settings-body";

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") options.onClose();
  };

  closeBtn.addEventListener("click", options.onClose);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) options.onClose();
  });
  dialog.addEventListener("click", (event) => event.stopPropagation());

  header.append(title, closeBtn);
  dialog.append(header, body);
  overlay.appendChild(dialog);
  root.appendChild(overlay);
  doc.addEventListener("keydown", onKeyDown);

  return {
    overlay,
    body,
    destroy: () => {
      overlay.remove();
      doc.removeEventListener("keydown", onKeyDown);
    },
  };
}

export function mountLocaleSettingsSection(params: {
  body: HTMLElement;
  current: Locale;
  onChange: (locale: Locale) => void;
}): HTMLElement {
  const doc = params.body.ownerDocument;
  const messages = getMessages();
  const section = doc.createElement("section");
  section.className = "wm-locale-settings";
  const label = doc.createElement("label");
  label.className = "wm-locale-settings-label";
  label.htmlFor = "wm-locale-select";
  label.textContent = messages.locale.label;
  const select = doc.createElement("select");
  select.id = "wm-locale-select";
  select.className = "wm-locale-settings-select";
  for (const value of ["tr", "en"] as const) {
    const option = doc.createElement("option");
    option.value = value;
    option.textContent = messages.locale[value];
    if (value === params.current) option.selected = true;
    select.appendChild(option);
  }
  select.addEventListener("change", () => {
    params.onChange(select.value as Locale);
  });
  section.append(label, select);
  params.body.appendChild(section);
  return section;
}

export function openProjectSettingsOverlay(params: {
  root: HTMLElement;
  previousClose?: () => void;
  editor: Editor;
  onProjectChange: () => void;
  onUiChange: () => void;
  onPersistenceChange: () => void;
  onLocaleChange: (locale: Locale) => void;
  reopen: () => void;
  onClosed: () => void;
}): () => void {
  params.previousClose?.();

  let settings: ReturnType<typeof ProjectSettingsController.mount> | undefined;
  let editorUiSettings:
    | ReturnType<typeof EditorUiSettingsController.mount>
    | undefined;
  let persistenceSettings:
    | ReturnType<typeof PersistenceSettingsController.mount>
    | undefined;
  let validationResults:
    | ReturnType<typeof ValidationResultsController.mount>
    | undefined;
  let shell: ReturnType<typeof createProjectSettingsOverlayShell> | undefined;

  const close = () => {
    settings?.destroy();
    editorUiSettings?.destroy();
    persistenceSettings?.destroy();
    validationResults?.destroy();
    shell?.destroy();
    params.onClosed();
  };

  shell = createProjectSettingsOverlayShell(params.root, {
    title: "Proje Ayarları",
    closeLabel: "Kapat",
    onClose: close,
  });

  mountLocaleSettingsSection({
    body: shell.body,
    current: loadStoredLocale(),
    onChange: (locale) => {
      params.onLocaleChange(locale);
      close();
      params.reopen();
    },
  });

  settings = ProjectSettingsController.mount({
    container: shell.body,
    editor: params.editor,
    onChange: params.onProjectChange,
  });
  editorUiSettings = EditorUiSettingsController.mount({
    container: shell.body,
    editor: params.editor,
    onChange: params.onUiChange,
  });
  persistenceSettings = PersistenceSettingsController.mount({
    container: shell.body,
    onChange: params.onPersistenceChange,
  });
  validationResults = ValidationResultsController.mount({
    container: shell.body,
    editor: params.editor,
  });

  return close;
}

export function listProjectPagesMeta(
  project: { pages?: readonly { id: ID; name?: string; title?: string; route?: string }[] },
): readonly { id: ID; name: string; route?: string }[] {
  return (project.pages ?? []).map((page) => ({
    id: page.id,
    name: page.name ?? page.title ?? "Sayfa",
    route: page.route,
  }));
}

export function openEditorPreviewOverlay(params: {
  root: HTMLElement;
  previousClose?: () => void;
  pageId: ID | undefined;
  bridge: PreviewHostEditorBridge;
  strictPreviewIsolation?: boolean;
}): (() => void) | undefined {
  params.previousClose?.();
  if (!params.pageId) return undefined;

  const { host, clearPreviewProject } = createSimulatorHost(params.bridge);
  const handle = SimulatorController.open(params.root, host, params.pageId, {
    strictIsolation: params.strictPreviewIsolation,
  });
  return () => {
    clearPreviewProject();
    handle.close();
  };
}
