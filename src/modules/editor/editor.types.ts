/**
 * @fileoverview Web editör yapılandırma ve durum tip tanımları.
 * @module editor
 */
import { ID, Timestamp } from "../common/core.types";
import type {
  EditorPanelInput,
  EditorPanelState,
  EditorPanelsConfig,
  PanelToolbarBuiltinAction,
} from "../panel/panel.types";
import { ProjectSchema } from "../project/project.types";
import type { Component } from "../component/component.types";
import type { BlockManagerBlockInput } from "../block/block.config.types";
import type { AssetType } from "../asset/asset.types";
import type { ElementCategory } from "../element/element.types";
import type { Layout } from "../layout/layout.types";
import type { ExtensionPackage } from "../extension/extension.types";

export type { BlockManagerBlockInput };

/** Panel mount ayarları — ortak alanlar */
export interface PanelMountOptions {
  readonly enabled?: boolean;
  readonly panelId?: ID;
  readonly container?: HTMLElement | string;
}

/** Sayfa listesi (layers) paneli */
export interface EditorPagesPanelOptions extends PanelMountOptions {
  /** İlk sayfayı otomatik render et (varsayılan: true) */
  readonly autoRenderFirstPage?: boolean;
}

/** Blok paleti paneli */
export interface EditorBlocksOptions extends PanelMountOptions {
  readonly includeBuiltins?: boolean;
  readonly includeProjectComponents?: boolean;
  readonly blocks?: readonly BlockManagerBlockInput[];
  readonly components?: readonly Component[];
}

/** Medya kütüphanesi paneli */
export interface EditorAssetsPanelOptions extends PanelMountOptions {
  readonly accept?: string;
  readonly maxUploadSize?: number;
  readonly gridColumns?: number;
}

/** Layout paneli */
export interface EditorLayoutsPanelOptions extends PanelMountOptions {
  readonly enableVisualEditor?: boolean;
}

/** Route paneli */
export interface EditorRoutesPanelOptions extends PanelMountOptions {
  /** Sayfa route alanı ile çift yönlü senkron (varsayılan: true) */
  readonly syncWithPages?: boolean;
}

/** Navigation paneli */
export interface EditorNavigationsPanelOptions extends PanelMountOptions {}

/** Component yöneticisi paneli */
export interface EditorComponentsPanelOptions extends PanelMountOptions {}

/** Eklentiler / UI Kit paneli */
export interface EditorExtensionsPanelOptions extends PanelMountOptions {}

/** Üst bar */
export interface EditorTopBarOptions {
  readonly enabled?: boolean;
  readonly showUndoRedo?: boolean;
  readonly showPreview?: boolean;
  readonly showCodeEditor?: boolean;
  readonly showSettings?: boolean;
  readonly showSave?: boolean;
  readonly showExport?: boolean;
  readonly showSiteExport?: boolean;
  readonly showImport?: boolean;
  readonly showPageSelector?: boolean;
  readonly showPublishToggle?: boolean;
  readonly saveDownloadsJson?: boolean;
  readonly onSave?: (project: ProjectSchema) => void | Promise<void>;
  readonly onExport?: (project: ProjectSchema) => void;
  readonly onImport?: (project: ProjectSchema) => void;
}

/** Editör davranış bayrakları */
export interface EditorFeaturesOptions {
  readonly history?: boolean;
  readonly dragDrop?: boolean;
  readonly autoSave?: boolean;
  readonly autoSaveInterval?: number;
  readonly validation?: boolean;
  readonly factory?: boolean;
  /** Boş / sayfasız projede ilk açılış sihirbazı (varsayılan: true) */
  readonly onboarding?: boolean;
  /**
   * Simülatör önizleme iframe'inde `allow-same-origin` kapatır (varsayılan: false).
   * Bazı canlı önizleme özellikleri kısıtlanabilir — bkz. threat-model.
   */
  readonly strictPreviewIsolation?: boolean;
}

/** Yerleşik UI panelleri */
export interface EditorUiOptions {
  readonly pages?: boolean | EditorPagesPanelOptions;
  readonly properties?: boolean | PanelMountOptions;
  readonly theme?: boolean | PanelMountOptions;
  readonly blocks?: boolean | EditorBlocksOptions;
  readonly assets?: boolean | EditorAssetsPanelOptions;
  readonly layouts?: boolean | EditorLayoutsPanelOptions;
  readonly routes?: boolean | EditorRoutesPanelOptions;
  readonly navigations?: boolean | EditorNavigationsPanelOptions;
  readonly components?: boolean | EditorComponentsPanelOptions;
  readonly api?: boolean | PanelMountOptions;
  readonly extensions?: boolean | EditorExtensionsPanelOptions;
  readonly topBar?: boolean | EditorTopBarOptions;
  /** Gelişmiş panel layout override */
  readonly layout?: EditorPanelsConfig | readonly EditorPanelInput[];
  readonly onToolbarAction?: (payload: {
    readonly panelId: ID;
    readonly action: PanelToolbarBuiltinAction | ID;
  }) => void;
}

/**
 * Editör başlatma seçenekleri.
 *
 * - `project`: yalnızca başlangıç snapshot'ı; runtime'da `getProject()` / `importProject()` kullanın
 * - `features`: davranış bayrakları
 * - `ui`: yerleşik paneller; `false` = headless (panel mount yok, canvas + API)
 * - `extensions`: boot sırasında kurulacak npm / defineExtension paketleri
 */
export interface EditorOptions {
  readonly container: HTMLElement | string;
  readonly project?: ProjectSchema;
  readonly features?: EditorFeaturesOptions;
  readonly ui?: EditorUiOptions | false;
  readonly extensions?: readonly ExtensionPackage[];
  /** Extension registry HTTP base (ör. http://localhost:3920) */
  readonly registryUrl?: string;
  readonly registryApiKey?: string;
  /** Extension telemetry sink */
  readonly onExtensionTelemetry?: (
    event: import("../extension/index").ExtensionTelemetryEvent,
  ) => void;
}

export interface ResolvedEditorFeatures {
  readonly history: boolean;
  readonly dragDrop: boolean;
  readonly autoSave: boolean;
  readonly autoSaveInterval: number;
  readonly validation: boolean;
  readonly factory: boolean;
  readonly onboarding: boolean;
  readonly strictPreviewIsolation: boolean;
}

export interface ResolvedPagesPanel extends EditorPagesPanelOptions {
  readonly enabled: true;
}

export interface ResolvedPanelMount extends PanelMountOptions {
  readonly enabled: true;
}

export interface ResolvedBlocksPanel extends EditorBlocksOptions {
  readonly enabled: true;
  readonly panelId: ID;
  readonly includeBuiltins: boolean;
  readonly includeProjectComponents: boolean;
}

export interface ResolvedAssetsPanel extends EditorAssetsPanelOptions {
  readonly enabled: true;
  readonly panelId: ID;
  readonly gridColumns: number;
}

export interface ResolvedLayoutsPanel extends EditorLayoutsPanelOptions {
  readonly enabled: true;
  readonly panelId: ID;
  readonly enableVisualEditor: boolean;
}

export interface ResolvedRoutesPanel extends EditorRoutesPanelOptions {
  readonly enabled: true;
  readonly panelId: ID;
  readonly syncWithPages: boolean;
}

export interface ResolvedNavigationsPanel extends EditorNavigationsPanelOptions {
  readonly enabled: true;
  readonly panelId: ID;
}

export interface ResolvedComponentsPanel extends EditorComponentsPanelOptions {
  readonly enabled: true;
  readonly panelId: ID;
}

export interface ResolvedExtensionsPanel extends EditorExtensionsPanelOptions {
  readonly enabled: true;
  readonly panelId: ID;
}

export interface ResolvedTopBar extends EditorTopBarOptions {
  readonly enabled: true;
  readonly showUndoRedo: boolean;
  readonly showPreview: boolean;
  readonly showCodeEditor: boolean;
  readonly showSettings: boolean;
  readonly showSave: boolean;
  readonly showExport: boolean;
  readonly showImport: boolean;
  readonly showPageSelector: boolean;
  readonly showPublishToggle: boolean;
  readonly saveDownloadsJson: boolean;
}

export interface ResolvedEditorUi {
  readonly enabled: boolean;
  readonly pages: ResolvedPagesPanel | null;
  readonly properties: ResolvedPanelMount | null;
  readonly theme: ResolvedPanelMount | null;
  readonly blocks: ResolvedBlocksPanel | null;
  readonly assets: ResolvedAssetsPanel | null;
  readonly layouts: ResolvedLayoutsPanel | null;
  readonly routes: ResolvedRoutesPanel | null;
  readonly navigations: ResolvedNavigationsPanel | null;
  readonly components: ResolvedComponentsPanel | null;
  readonly api: ResolvedPanelMount | null;
  readonly extensions: ResolvedExtensionsPanel | null;
  readonly topBar: ResolvedTopBar | null;
  readonly layout?: EditorPanelsConfig | readonly EditorPanelInput[];
  readonly onToolbarAction?: EditorUiOptions["onToolbarAction"];
}

export interface ResolvedEditorOptions {
  readonly container: HTMLElement | string;
  readonly project: ProjectSchema;
  readonly features: ResolvedEditorFeatures;
  readonly ui: ResolvedEditorUi;
  /** Boot-time npm / defineExtension paketleri */
  readonly extensions?: readonly ExtensionPackage[];
  readonly registryUrl?: string;
  readonly registryApiKey?: string;
  readonly onExtensionTelemetry?: EditorOptions["onExtensionTelemetry"];
}

export type InspectorContextType =
  | "page"
  | "element"
  | "component"
  | "layout"
  | "layoutSlot"
  | "route"
  | "navItem"
  | "asset"
  | "apiEndpoint";

export interface InspectorContext {
  readonly type: InspectorContextType;
  readonly id?: ID;
  readonly parentId?: ID;
  readonly slotKey?: string;
}

export type CanvasViewportPreset = "mobile" | "tablet" | "desktop" | "full";

export interface EditorState {
  readonly currentPage?: ID;
  readonly selectedElement?: ID;
  readonly inspectorContext?: InspectorContext;
  readonly layoutEditMode?: ID;
  readonly componentEditMode?: ID;
  readonly viewport?: CanvasViewportPreset;
  readonly codeEditorOpen?: boolean;
  readonly isDirty: boolean;
  readonly lastSaved?: Timestamp;
  readonly panels?: EditorPanelState;
}

export interface AssetPickerOptions {
  readonly types?: readonly AssetType[];
  readonly onSelect: (assetId: ID) => void;
  readonly onCancel?: () => void;
}

export interface SaveElementAsComponentOptions {
  readonly name: string;
  readonly category?: ElementCategory;
  readonly group?: string;
  readonly replaceOnPage?: boolean;
}

export interface SaveElementAsLayoutOptions {
  readonly name: string;
  readonly description?: string;
  readonly category?: ElementCategory;
  readonly group?: string;
  readonly applyToCurrentPage?: boolean;
}

/* Deprecated alias'lar kaldırıldı — EditorOptions / EditorPagesPanelOptions / PanelMountOptions kullanın */