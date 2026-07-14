/**
 * @fileoverview Editör arayüz tercihleri — yükleme, kaydetme, options birleştirme
 * @module editor/runtime-preferences
 */
import type {
  EditorOptions,
  EditorUiOptions,
  ResolvedEditorOptions,
  ResolvedEditorUi,
} from "../../modules/editor/editor.types";
import type { ID } from "../../modules/common/index";
import type { EditorPanelLayout } from "../../modules/panel/index";
import type {
  EditorPanelPreferenceKey,
  EditorUiPreferences,
} from "../../modules/editor/runtime-preferences.types";

export const EDITOR_UI_PREFS_STORAGE_KEY = "wm-editor-ui-prefs" as const;

export const LEFT_PANEL_PREFERENCE_KEYS: readonly EditorPanelPreferenceKey[] = [
  "palette",
  "assets",
  "layouts",
  "components",
  "layers",
  "routes",
  "navigations",
  "theme",
  "extensions",
];

const PANEL_PREF_TYPE: Record<EditorPanelPreferenceKey, string> = {
  palette: "palette",
  assets: "assets",
  layouts: "layouts",
  components: "components",
  layers: "layers",
  routes: "routes",
  navigations: "navigations",
  theme: "theme",
  extensions: "extensions",
  properties: "properties",
  api: "api",
};

export function getDefaultEditorUiPreferences(): EditorUiPreferences {
  return {
    panels: {
      palette: true,
      assets: true,
      layouts: true,
      components: true,
      layers: true,
      routes: true,
      navigations: true,
      theme: true,
      extensions: true,
      properties: true,
      api: true,
    },
    topBar: {
      enabled: true,
      showUndoRedo: true,
      showPreview: true,
      showCodeEditor: true,
      showSettings: true,
      showSave: true,
      showExport: true,
      showImport: true,
      showPageSelector: true,
      showPublishToggle: true,
      saveDownloadsJson: false,
    },
    features: {
      history: true,
      dragDrop: true,
      autoSave: false,
      autoSaveInterval: 30_000,
      validation: true,
      factory: false,
    },
    advanced: {
      syncWithPages: true,
      enableVisualEditor: true,
      autoRenderFirstPage: true,
      includeBuiltins: true,
      includeProjectComponents: true,
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function mergeBool(
  source: unknown,
  key: string,
  fallback: boolean,
): boolean {
  if (!isObject(source)) return fallback;
  return typeof source[key] === "boolean" ? source[key]! : fallback;
}

function mergeNumber(
  source: unknown,
  key: string,
  fallback: number,
): number {
  if (!isObject(source)) return fallback;
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function loadEditorUiPreferences(): EditorUiPreferences {
  const defaults = getDefaultEditorUiPreferences();
  if (typeof localStorage === "undefined") {
    return defaults;
  }

  try {
    const raw = localStorage.getItem(EDITOR_UI_PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<EditorUiPreferences>;
    const panels = parsed.panels;
    const topBar = parsed.topBar;
    const features = parsed.features;
    const advanced = parsed.advanced;

    return {
      panels: {
        palette: mergeBool(panels, "palette", defaults.panels.palette),
        assets: mergeBool(panels, "assets", defaults.panels.assets),
        layouts: mergeBool(panels, "layouts", defaults.panels.layouts),
        components: mergeBool(
          panels,
          "components",
          defaults.panels.components,
        ),
        layers: mergeBool(panels, "layers", defaults.panels.layers),
        routes: mergeBool(panels, "routes", defaults.panels.routes),
        navigations: mergeBool(
          panels,
          "navigations",
          defaults.panels.navigations,
        ),
        theme: mergeBool(panels, "theme", defaults.panels.theme),
        extensions: mergeBool(
          panels,
          "extensions",
          defaults.panels.extensions,
        ),
        properties: mergeBool(panels, "properties", defaults.panels.properties),
        api: mergeBool(panels, "api", defaults.panels.api),
      },
      topBar: {
        enabled: mergeBool(topBar, "enabled", defaults.topBar.enabled),
        showUndoRedo: mergeBool(
          topBar,
          "showUndoRedo",
          defaults.topBar.showUndoRedo,
        ),
        showPreview: mergeBool(
          topBar,
          "showPreview",
          defaults.topBar.showPreview,
        ),
        showCodeEditor: mergeBool(
          topBar,
          "showCodeEditor",
          defaults.topBar.showCodeEditor,
        ),
        showSettings: mergeBool(
          topBar,
          "showSettings",
          defaults.topBar.showSettings,
        ),
        showSave: mergeBool(topBar, "showSave", defaults.topBar.showSave),
        showExport: mergeBool(topBar, "showExport", defaults.topBar.showExport),
        showImport: mergeBool(topBar, "showImport", defaults.topBar.showImport),
        showPageSelector: mergeBool(
          topBar,
          "showPageSelector",
          defaults.topBar.showPageSelector,
        ),
        showPublishToggle: mergeBool(
          topBar,
          "showPublishToggle",
          defaults.topBar.showPublishToggle,
        ),
        saveDownloadsJson: mergeBool(
          topBar,
          "saveDownloadsJson",
          defaults.topBar.saveDownloadsJson,
        ),
      },
      features: {
        history: mergeBool(features, "history", defaults.features.history),
        dragDrop: mergeBool(features, "dragDrop", defaults.features.dragDrop),
        autoSave: mergeBool(features, "autoSave", defaults.features.autoSave),
        autoSaveInterval: mergeNumber(
          features,
          "autoSaveInterval",
          defaults.features.autoSaveInterval,
        ),
        validation: mergeBool(
          features,
          "validation",
          defaults.features.validation,
        ),
        factory: mergeBool(features, "factory", defaults.features.factory),
      },
      advanced: {
        syncWithPages: mergeBool(
          advanced,
          "syncWithPages",
          defaults.advanced.syncWithPages,
        ),
        enableVisualEditor: mergeBool(
          advanced,
          "enableVisualEditor",
          defaults.advanced.enableVisualEditor,
        ),
        autoRenderFirstPage: mergeBool(
          advanced,
          "autoRenderFirstPage",
          defaults.advanced.autoRenderFirstPage,
        ),
        includeBuiltins: mergeBool(
          advanced,
          "includeBuiltins",
          defaults.advanced.includeBuiltins,
        ),
        includeProjectComponents: mergeBool(
          advanced,
          "includeProjectComponents",
          defaults.advanced.includeProjectComponents,
        ),
      },
    };
  } catch {
    return defaults;
  }
}

export function saveEditorUiPreferences(prefs: EditorUiPreferences): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(EDITOR_UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
}

export function mergeEditorOptionsWithStoredPreferences(
  options: EditorOptions,
): EditorOptions {
  const prefs = loadEditorUiPreferences();
  if (options.ui === false) {
    return options;
  }

  let ui: EditorUiOptions = { ...(options.ui ?? {}) };

  // Paneller her zaman mount edilir; görünürlük runtime'da uiPreferences ile yönetilir.

  if (!prefs.topBar.enabled) {
    ui = { ...ui, topBar: false };
  } else {
    const currentTopBar =
      ui.topBar === false || ui.topBar === undefined
        ? {}
        : ui.topBar === true
          ? {}
          : ui.topBar;
    ui = {
      ...ui,
      topBar: {
        ...currentTopBar,
        showUndoRedo: prefs.topBar.showUndoRedo,
        showPreview: prefs.topBar.showPreview,
        showCodeEditor: prefs.topBar.showCodeEditor,
        showSettings: prefs.topBar.showSettings,
        showSave: prefs.topBar.showSave,
        showExport: prefs.topBar.showExport,
        showImport: prefs.topBar.showImport,
        showPageSelector: prefs.topBar.showPageSelector,
        showPublishToggle: prefs.topBar.showPublishToggle,
        saveDownloadsJson: prefs.topBar.saveDownloadsJson,
      },
    };
  }

  const features = {
    ...(options.features ?? {}),
    history: prefs.features.history,
    dragDrop: prefs.features.dragDrop,
    autoSave: prefs.features.autoSave,
    autoSaveInterval: prefs.features.autoSaveInterval,
    validation: prefs.features.validation,
    factory: prefs.features.factory,
  };

  if (ui.routes && typeof ui.routes === "object") {
    ui = {
      ...ui,
      routes: { ...ui.routes, syncWithPages: prefs.advanced.syncWithPages },
    };
  }

  if (ui.layouts && typeof ui.layouts === "object") {
    ui = {
      ...ui,
      layouts: {
        ...ui.layouts,
        enableVisualEditor: prefs.advanced.enableVisualEditor,
      },
    };
  }

  if (ui.pages && typeof ui.pages === "object") {
    ui = {
      ...ui,
      pages: {
        ...ui.pages,
        autoRenderFirstPage: prefs.advanced.autoRenderFirstPage,
      },
    };
  }

  if (ui.blocks && typeof ui.blocks === "object") {
    ui = {
      ...ui,
      blocks: {
        ...ui.blocks,
        includeBuiltins: prefs.advanced.includeBuiltins,
        includeProjectComponents: prefs.advanced.includeProjectComponents,
      },
    };
  }

  return { ...options, ui, features };
}

export function resolvePanelIdFromLayout(
  layout: EditorPanelLayout,
  key: EditorPanelPreferenceKey,
): ID | null {
  const type = PANEL_PREF_TYPE[key];
  const panel = layout.panels.find(
    (entry) => entry.type === type || entry.id === type,
  );
  return panel?.id ?? null;
}

export function panelPreferenceKeyFromPanelId(
  layout: EditorPanelLayout,
  panelId: ID,
): EditorPanelPreferenceKey | null {
  const panel = layout.panels.find((entry) => entry.id === panelId);
  if (!panel) return null;
  for (const [key, type] of Object.entries(PANEL_PREF_TYPE) as [
    EditorPanelPreferenceKey,
    string,
  ][]) {
    if (panel.type === type || panel.id === type) {
      return key;
    }
  }
  return null;
}

export function resolvePanelIdForPreference(
  ui: ResolvedEditorUi,
  key: EditorPanelPreferenceKey,
  layout?: EditorPanelLayout,
): string | null {
  if (layout) {
    const fromLayout = resolvePanelIdFromLayout(layout, key);
    if (fromLayout) return fromLayout;
  }

  if (!ui.enabled) return null;

  switch (key) {
    case "palette":
      return ui.blocks ? (ui.blocks.panelId ?? "palette") : "palette";
    case "assets":
      return ui.assets ? (ui.assets.panelId ?? "assets") : "assets";
    case "layouts":
      return ui.layouts ? (ui.layouts.panelId ?? "layouts") : "layouts";
    case "components":
      return ui.components ? (ui.components.panelId ?? "components") : "components";
    case "layers":
      return ui.pages ? (ui.pages.panelId ?? "layers") : "layers";
    case "routes":
      return ui.routes ? (ui.routes.panelId ?? "routes") : "routes";
    case "navigations":
      return ui.navigations ? (ui.navigations.panelId ?? "navigations") : "navigations";
    case "theme":
      return ui.theme ? (ui.theme.panelId ?? "theme") : "theme";
    case "extensions":
      return ui.extensions
        ? (ui.extensions.panelId ?? "extensions")
        : "extensions";
    case "properties":
      return ui.properties ? (ui.properties.panelId ?? "properties") : "properties";
    case "api":
      return ui.api ? (ui.api.panelId ?? "api") : "api";
    default:
      return PANEL_PREF_TYPE[key] ?? null;
  }
}

export function editorUiPreferencesFromResolved(
  resolved: ResolvedEditorOptions,
): EditorUiPreferences {
  const defaults = getDefaultEditorUiPreferences();
  const ui = resolved.ui;

  if (!ui.enabled) {
    return defaults;
  }

  const panelEnabled = (key: EditorPanelPreferenceKey): boolean => {
    switch (key) {
      case "palette":
        return ui.blocks !== null;
      case "assets":
        return ui.assets !== null;
      case "layouts":
        return ui.layouts !== null;
      case "components":
        return ui.components !== null;
      case "layers":
        return ui.pages !== null;
      case "routes":
        return ui.routes !== null;
      case "navigations":
        return ui.navigations !== null;
      case "theme":
        return ui.theme !== null;
      case "extensions":
        return ui.extensions !== null;
      case "properties":
        return ui.properties !== null;
      case "api":
        return ui.api !== null;
      default:
        return true;
    }
  };

  const topBar = ui.topBar;

  return {
    panels: {
      palette: panelEnabled("palette"),
      assets: panelEnabled("assets"),
      layouts: panelEnabled("layouts"),
      components: panelEnabled("components"),
      layers: panelEnabled("layers"),
      routes: panelEnabled("routes"),
      navigations: panelEnabled("navigations"),
      theme: panelEnabled("theme"),
      extensions: panelEnabled("extensions"),
      properties: panelEnabled("properties"),
      api: panelEnabled("api"),
    },
    topBar: topBar
      ? {
          enabled: true,
          showUndoRedo: topBar.showUndoRedo,
          showPreview: topBar.showPreview,
          showCodeEditor: topBar.showCodeEditor,
          showSettings: topBar.showSettings,
          showSave: topBar.showSave,
          showExport: topBar.showExport,
          showImport: topBar.showImport,
          showPageSelector: topBar.showPageSelector,
          showPublishToggle: topBar.showPublishToggle,
          saveDownloadsJson: topBar.saveDownloadsJson,
        }
      : { ...defaults.topBar, enabled: false },
    features: { ...resolved.features },
    advanced: {
      syncWithPages: ui.routes?.syncWithPages ?? defaults.advanced.syncWithPages,
      enableVisualEditor:
        ui.layouts?.enableVisualEditor ?? defaults.advanced.enableVisualEditor,
      autoRenderFirstPage:
        ui.pages?.autoRenderFirstPage ?? defaults.advanced.autoRenderFirstPage,
      includeBuiltins:
        ui.blocks?.includeBuiltins ?? defaults.advanced.includeBuiltins,
      includeProjectComponents:
        ui.blocks?.includeProjectComponents ??
        defaults.advanced.includeProjectComponents,
    },
  };
}
