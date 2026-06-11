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

/** Sayfa özellikleri paneli ayarları — varsayılan: açık */
export interface EditorPagePropertiesConfig {
  /** false ise özellikler paneli mount edilmez */
  readonly enabled?: boolean;
  /** Hedef panel id (varsayılan: "properties") */
  readonly panelId?: ID;
  /** Özel mount noktası */
  readonly container?: HTMLElement | string;
}

/** Sayfa listesi paneli ayarları — varsayılan: açık */
export interface EditorPageListConfig {
  /** false ise sayfa listesi mount edilmez */
  readonly enabled?: boolean;
  /** Hedef panel id (varsayılan: "layers") */
  readonly panelId?: ID;
  /** Özel mount noktası (ör. "#my-pages"); panelId yerine geçer */
  readonly container?: HTMLElement | string;
  /** İlk sayfayı otomatik render et (varsayılan: true) */
  readonly autoRenderFirstPage?: boolean;
}

export interface EditorConfig {
  /** Editörün ana kapsayıcısı (root shell); sayfa render hedefi değildir */
  readonly container?: HTMLElement | string;
  readonly project?: ProjectSchema;
  readonly panels?: EditorPanelsConfig | readonly EditorPanelInput[];
  /**
   * Sayfa listesi paneli.
   * - `true` veya verilmezse: varsayılan layers panelinde otomatik gösterilir
   * - `false`: kapalı
   * - `{ container: "#my-pages" }`: özel tasarımda istediğin yere mount
   */
  readonly pageList?: boolean | EditorPageListConfig;
  /**
   * Sayfa özellikleri paneli.
   * - `true` veya verilmezse: sağ panelde seçili sayfa özellikleri düzenlenir
   * - `false`: kapalı
   */
  readonly pageProperties?: boolean | EditorPagePropertiesConfig;
  /** Özel toolbar aksiyonları için callback */
  readonly onPanelToolbarAction?: (payload: {
    readonly panelId: ID;
    readonly action: PanelToolbarBuiltinAction | ID;
  }) => void;
  readonly enableHistory?: boolean;
  readonly enableDragDrop?: boolean;
  readonly autoSave?: boolean;
  readonly autoSaveInterval?: number;
  readonly apiBaseUrl?: string;
  readonly enableValidation?: boolean;
  readonly enableFactory?: boolean;
}

export interface EditorState {
  readonly currentPage?: ID;
  readonly selectedElement?: ID;
  readonly isDirty: boolean;
  readonly lastSaved?: Timestamp;
  readonly panels?: EditorPanelState;
}
