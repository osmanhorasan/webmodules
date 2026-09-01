/**
 * @fileoverview EditorOptions normalizasyonu
 * @module editor/options
 */
import { ProjectControllers } from "../project/project.controllers";
import type {
  EditorAssetsPanelOptions,
  EditorBlocksOptions,
  EditorComponentsPanelOptions,
  EditorLayoutsPanelOptions,
  EditorNavigationsPanelOptions,
  EditorOptions,
  EditorPagesPanelOptions,
  EditorRoutesPanelOptions,
  EditorTopBarOptions,
  PanelMountOptions,
  ResolvedAssetsPanel,
  ResolvedBlocksPanel,
  ResolvedComponentsPanel,
  ResolvedEditorFeatures,
  ResolvedEditorOptions,
  ResolvedEditorUi,
  ResolvedExtensionsPanel,
  ResolvedLayoutsPanel,
  ResolvedNavigationsPanel,
  ResolvedPagesPanel,
  ResolvedPanelMount,
  ResolvedRoutesPanel,
  ResolvedTopBar,
} from "../../modules/editor/editor.types";
import { mergeEditorOptionsWithStoredPreferences } from "./editor-runtime-preferences.helpers";

function resolvePanelMount<T extends PanelMountOptions>(
  value: boolean | T | undefined,
  defaults: T,
): (T & { enabled: true }) | null {
  if (value === false) {
    return null;
  }

  if (value === true || value === undefined) {
    return { ...defaults, enabled: true };
  }

  if (value.enabled === false) {
    return null;
  }

  return { ...defaults, ...value, enabled: true };
}

function resolvePagesPanel(
  value: boolean | EditorPagesPanelOptions | undefined,
): ResolvedPagesPanel | null {
  return resolvePanelMount(value, {
    panelId: "layers",
    autoRenderFirstPage: true,
  });
}

function resolvePropertiesPanel(
  value: boolean | PanelMountOptions | undefined,
): ResolvedPanelMount | null {
  return resolvePanelMount(value, {
    panelId: "properties",
  });
}

function resolveThemePanel(
  value: boolean | PanelMountOptions | undefined,
): ResolvedPanelMount | null {
  return resolvePanelMount(value, {
    panelId: "theme",
  });
}

function resolveBlocksPanel(
  value: boolean | EditorBlocksOptions | undefined,
): ResolvedBlocksPanel | null {
  const resolved = resolvePanelMount(value, {
    panelId: "palette",
    includeBuiltins: true,
    includeProjectComponents: true,
  });

  if (!resolved) {
    return null;
  }

  return {
    ...resolved,
    panelId: resolved.panelId ?? "palette",
    includeBuiltins: resolved.includeBuiltins ?? true,
    includeProjectComponents: resolved.includeProjectComponents ?? true,
  };
}

function resolveAssetsPanel(
  value: boolean | EditorAssetsPanelOptions | undefined,
): ResolvedAssetsPanel | null {
  const resolved = resolvePanelMount(value, {
    panelId: "assets",
    gridColumns: 3,
  });
  if (!resolved) return null;
  return {
    ...resolved,
    panelId: resolved.panelId ?? "assets",
    gridColumns: resolved.gridColumns ?? 3,
  };
}

function resolveLayoutsPanel(
  value: boolean | EditorLayoutsPanelOptions | undefined,
): ResolvedLayoutsPanel | null {
  const resolved = resolvePanelMount(value, {
    panelId: "layouts",
    enableVisualEditor: true,
  });
  if (!resolved) return null;
  return {
    ...resolved,
    panelId: resolved.panelId ?? "layouts",
    enableVisualEditor: resolved.enableVisualEditor ?? true,
  };
}

function resolveRoutesPanel(
  value: boolean | EditorRoutesPanelOptions | undefined,
): ResolvedRoutesPanel | null {
  const resolved = resolvePanelMount(value, {
    panelId: "routes",
    syncWithPages: true,
  });
  if (!resolved) return null;
  return {
    ...resolved,
    panelId: resolved.panelId ?? "routes",
    syncWithPages: resolved.syncWithPages ?? true,
  };
}

function resolveNavigationsPanel(
  value: boolean | EditorNavigationsPanelOptions | undefined,
): ResolvedNavigationsPanel | null {
  const resolved = resolvePanelMount(value, { panelId: "navigations" });
  if (!resolved) return null;
  return { ...resolved, panelId: resolved.panelId ?? "navigations" };
}

function resolveComponentsPanel(
  value: boolean | EditorComponentsPanelOptions | undefined,
): ResolvedComponentsPanel | null {
  const resolved = resolvePanelMount(value, { panelId: "components" });
  if (!resolved) return null;
  return { ...resolved, panelId: resolved.panelId ?? "components" };
}

function resolveApiPanel(
  value: boolean | PanelMountOptions | undefined,
): ResolvedPanelMount | null {
  return resolvePanelMount(value, { panelId: "api" });
}

function resolveTopBar(
  value: boolean | EditorTopBarOptions | undefined,
): ResolvedTopBar | null {
  if (value === false) return null;
  if (value === true || value === undefined) {
    return {
      enabled: true,
      showUndoRedo: true,
      showPreview: true,
      showCodeEditor: true,
      showSettings: true,
      showSave: true,
      showExport: true,
      showSiteExport: true,
      showImport: true,
      showPageSelector: true,
      showPublishToggle: true,
      saveDownloadsJson: false,
    };
  }
  if (value.enabled === false) return null;
  return {
    enabled: true,
    showUndoRedo: value.showUndoRedo ?? true,
    showPreview: value.showPreview ?? true,
    showCodeEditor: value.showCodeEditor ?? true,
    showSettings: value.showSettings ?? true,
    showSave: value.showSave ?? true,
    showExport: value.showExport ?? true,
    showSiteExport: value.showSiteExport ?? true,
    showImport: value.showImport ?? true,
    showPageSelector: value.showPageSelector ?? true,
    showPublishToggle: value.showPublishToggle ?? true,
    saveDownloadsJson: value.saveDownloadsJson ?? false,
    onSave: value.onSave,
    onExport: value.onExport,
    onImport: value.onImport,
  };
}

function resolveFeatures(
  features: EditorOptions["features"],
): ResolvedEditorFeatures {
  return {
    history: features?.history ?? true,
    dragDrop: features?.dragDrop ?? true,
    autoSave: features?.autoSave ?? false,
    autoSaveInterval: features?.autoSaveInterval ?? 30_000,
    validation: features?.validation ?? true,
    factory: features?.factory ?? false,
    onboarding: features?.onboarding ?? true,
    strictPreviewIsolation: features?.strictPreviewIsolation ?? false,
  };
}

function resolveExtensionsPanel(
  value: boolean | PanelMountOptions | undefined,
): ResolvedExtensionsPanel | null {
  const resolved = resolvePanelMount(value, {
    panelId: "extensions",
  });
  if (!resolved) return null;
  return {
    ...resolved,
    panelId: resolved.panelId ?? "extensions",
  };
}

function resolveUi(ui: EditorOptions["ui"]): ResolvedEditorUi {
  if (ui === false) {
    return {
      enabled: false,
      pages: null,
      properties: null,
      theme: null,
      blocks: null,
      assets: null,
      layouts: null,
      routes: null,
      navigations: null,
      components: null,
      api: null,
      extensions: null,
      topBar: null,
    };
  }

  const source = ui ?? {};

  return {
    enabled: true,
    pages: resolvePagesPanel(source.pages),
    properties: resolvePropertiesPanel(source.properties),
    theme: resolveThemePanel(source.theme),
    blocks: resolveBlocksPanel(source.blocks),
    assets: resolveAssetsPanel(source.assets),
    layouts: resolveLayoutsPanel(source.layouts),
    routes: resolveRoutesPanel(source.routes),
    navigations: resolveNavigationsPanel(source.navigations),
    components: resolveComponentsPanel(source.components),
    api: resolveApiPanel(source.api),
    extensions: resolveExtensionsPanel(source.extensions),
    topBar: resolveTopBar(source.topBar),
    layout: source.layout,
    onToolbarAction: source.onToolbarAction,
  };
}

export function normalizeEditorOptions(
  options: EditorOptions,
): ResolvedEditorOptions {
  const merged = mergeEditorOptionsWithStoredPreferences(options);
  const project =
    merged.project ??
    options.project ??
    ProjectControllers.create(
      ProjectControllers.createMetadata("Yeni Proje", "1.0.0"),
    );

  return {
    container: merged.container,
    project: ProjectControllers.ensureTheme(
      JSON.parse(JSON.stringify(project)),
    ),
    features: resolveFeatures(merged.features),
    ui: resolveUi(merged.ui),
    extensions: merged.extensions ?? options.extensions,
    registryUrl: merged.registryUrl ?? options.registryUrl,
    registryApiKey: merged.registryApiKey ?? options.registryApiKey,
    onExtensionTelemetry:
      merged.onExtensionTelemetry ?? options.onExtensionTelemetry,
  };
}
