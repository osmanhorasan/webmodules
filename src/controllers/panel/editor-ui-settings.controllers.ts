/**
 * @fileoverview Editör arayüz ayarları — paneller, üst bar, özellikler
 * @module panel/editor-ui-settings
 */
import type Editor from "../editor/editor.controllers";
import type { EditorUiPreferences } from "../../modules/editor/runtime-preferences.types";
import {
  PropertyFormController,
  type PropertyField,
} from "../ui/property-form/property-form.controllers";

const PANEL_FIELDS: readonly PropertyField[] = [
  { path: "panels.palette", label: "Bloklar", type: "boolean", section: "Paneller" },
  { path: "panels.assets", label: "Medya", type: "boolean", section: "Paneller" },
  { path: "panels.layouts", label: "Layout", type: "boolean", section: "Paneller" },
  { path: "panels.components", label: "Bileşenler", type: "boolean", section: "Paneller" },
  { path: "panels.layers", label: "Sayfalar", type: "boolean", section: "Paneller" },
  { path: "panels.routes", label: "Rotalar", type: "boolean", section: "Paneller" },
  { path: "panels.navigations", label: "Navigasyon", type: "boolean", section: "Paneller" },
  { path: "panels.theme", label: "Tema", type: "boolean", section: "Paneller" },
  { path: "panels.extensions", label: "Eklentiler", type: "boolean", section: "Paneller" },
  { path: "panels.properties", label: "Özellikler", type: "boolean", section: "Paneller" },
  { path: "panels.api", label: "API", type: "boolean", section: "Paneller" },
];

const TOP_BAR_FIELDS: readonly PropertyField[] = [
  { path: "topBar.enabled", label: "Üst bar", type: "boolean", section: "Üst bar" },
  {
    path: "topBar.showPageSelector",
    label: "Sayfa seçici",
    type: "boolean",
    section: "Üst bar",
  },
  {
    path: "topBar.showUndoRedo",
    label: "Geri al / Yinele",
    type: "boolean",
    section: "Üst bar",
  },
  { path: "topBar.showSave", label: "Kaydet", type: "boolean", section: "Üst bar" },
  { path: "topBar.showExport", label: "Dışa aktar", type: "boolean", section: "Üst bar" },
  { path: "topBar.showImport", label: "İçe aktar", type: "boolean", section: "Üst bar" },
  {
    path: "topBar.showPublishToggle",
    label: "Yayınla",
    type: "boolean",
    section: "Üst bar",
  },
  { path: "topBar.showPreview", label: "Önizleme", type: "boolean", section: "Üst bar" },
  {
    path: "topBar.showCodeEditor",
    label: "Kod editörü",
    type: "boolean",
    section: "Üst bar",
  },
  { path: "topBar.showSettings", label: "Ayarlar", type: "boolean", section: "Üst bar" },
  {
    path: "topBar.saveDownloadsJson",
    label: "Kaydet JSON indirsin",
    type: "boolean",
    section: "Üst bar",
  },
];

const FEATURE_FIELDS: readonly PropertyField[] = [
  { path: "features.history", label: "Geçmiş (undo/redo)", type: "boolean", section: "Editör" },
  { path: "features.dragDrop", label: "Sürükle-bırak", type: "boolean", section: "Editör" },
  { path: "features.autoSave", label: "Otomatik kayıt", type: "boolean", section: "Editör" },
  {
    path: "features.autoSaveInterval",
    label: "Otomatik kayıt aralığı (ms)",
    type: "number",
    section: "Editör",
  },
  { path: "features.validation", label: "Doğrulama", type: "boolean", section: "Editör" },
  { path: "features.factory", label: "Fabrika modu", type: "boolean", section: "Editör" },
];

const ADVANCED_FIELDS: readonly PropertyField[] = [
  {
    path: "advanced.syncWithPages",
    label: "Rota ↔ sayfa senkronu",
    type: "boolean",
    section: "Gelişmiş",
  },
  {
    path: "advanced.enableVisualEditor",
    label: "Layout görsel editör",
    type: "boolean",
    section: "Gelişmiş",
  },
  {
    path: "advanced.autoRenderFirstPage",
    label: "İlk sayfayı otomatik aç",
    type: "boolean",
    section: "Gelişmiş",
  },
  {
    path: "advanced.includeBuiltins",
    label: "Yerleşik bloklar",
    type: "boolean",
    section: "Gelişmiş",
  },
  {
    path: "advanced.includeProjectComponents",
    label: "Proje bileşenleri (bloklar)",
    type: "boolean",
    section: "Gelişmiş",
  },
];

const ALL_FIELDS: readonly PropertyField[] = [
  ...PANEL_FIELDS,
  ...TOP_BAR_FIELDS,
  ...FEATURE_FIELDS,
  ...ADVANCED_FIELDS,
];

function getByPath(source: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = source;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function setByPath(target: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split(".");
  let cur: Record<string, unknown> = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i]!;
    if (!cur[key] || typeof cur[key] !== "object") {
      cur[key] = {};
    }
    cur = cur[key] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]!] = value;
}

function preferencesToValues(prefs: EditorUiPreferences): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of ALL_FIELDS) {
    values[field.path] = getByPath(
      prefs as unknown as Record<string, unknown>,
      field.path,
    );
  }
  return values;
}

function patchPreferences(
  prefs: EditorUiPreferences,
  path: string,
  value: unknown,
): EditorUiPreferences {
  const next = JSON.parse(JSON.stringify(prefs)) as EditorUiPreferences;
  setByPath(next as unknown as Record<string, unknown>, path, value);
  return next;
}

export interface EditorUiSettingsMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onChange?: () => void;
}

export interface EditorUiSettingsMountResult {
  readonly root: HTMLElement;
  destroy(): void;
}

export namespace EditorUiSettingsController {
  export function mount(
    options: EditorUiSettingsMountOptions,
  ): EditorUiSettingsMountResult {
    let prefs = options.editor.getEditorUiPreferences();
    let values = preferencesToValues(prefs);

    const hint = options.container.ownerDocument.createElement("p");
    hint.className = "wm-editor-ui-settings-hint";
    hint.textContent =
      "Paneller ve üst bar anında uygulanır. Tüm panellerin görünmesi için sayfayı bir kez yenileyin.";
    options.container.appendChild(hint);

    const formHost = options.container.ownerDocument.createElement("div");
    options.container.appendChild(formHost);

    const form = PropertyFormController.mount({
      container: formHost,
      fields: ALL_FIELDS,
      values,
      debounceMs: 0,
      onChange: (path, value) => {
        prefs = patchPreferences(prefs, path, value);
        options.editor.applyEditorUiPreferences(prefs);
        values = preferencesToValues(options.editor.getEditorUiPreferences());
        form.update(ALL_FIELDS, values);
        options.onChange?.();
      },
    });

    return {
      root: form.root,
      destroy() {
        hint.remove();
        form.destroy();
      },
    };
  }
}
