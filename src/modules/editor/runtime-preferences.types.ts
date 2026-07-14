/**
 * @fileoverview Editör arayüz tercihleri — paneller, üst bar, özellikler
 * @module editor/runtime-preferences
 */

export type EditorPanelPreferenceKey =
  | "palette"
  | "assets"
  | "layouts"
  | "components"
  | "layers"
  | "routes"
  | "navigations"
  | "theme"
  | "extensions"
  | "properties"
  | "api";

export interface EditorPanelPreferences {
  readonly palette: boolean;
  readonly assets: boolean;
  readonly layouts: boolean;
  readonly components: boolean;
  readonly layers: boolean;
  readonly routes: boolean;
  readonly navigations: boolean;
  readonly theme: boolean;
  readonly extensions: boolean;
  readonly properties: boolean;
  readonly api: boolean;
}

export interface EditorTopBarPreferences {
  readonly enabled: boolean;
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

export interface EditorFeaturePreferences {
  readonly history: boolean;
  readonly dragDrop: boolean;
  readonly autoSave: boolean;
  readonly autoSaveInterval: number;
  readonly validation: boolean;
  readonly factory: boolean;
}

export interface EditorAdvancedPreferences {
  readonly syncWithPages: boolean;
  readonly enableVisualEditor: boolean;
  readonly autoRenderFirstPage: boolean;
  readonly includeBuiltins: boolean;
  readonly includeProjectComponents: boolean;
}

export interface EditorUiPreferences {
  readonly panels: EditorPanelPreferences;
  readonly topBar: EditorTopBarPreferences;
  readonly features: EditorFeaturePreferences;
  readonly advanced: EditorAdvancedPreferences;
}
