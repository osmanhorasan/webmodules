/**
 * @fileoverview Editör panel tip tanımları
 * @module panel
 *
 * Ne iş yapar?
 * Editör chrome panel yapılandırması, layout ve runtime state tiplerini modeller.
 *
 * Nerede kullanılır?
 * - controllers/panel
 * - controllers/editor
 * - modules/editor
 */
import type { ID } from "../common/index";

export const EDITOR_PANEL_ATTR = "data-wm-panel" as const;
export const EDITOR_ZONE_ATTR = "data-wm-zone" as const;
export const DEFAULT_CANVAS_PANEL_ID = "canvas" as const;
export const DEFAULT_CANVAS_SELECTOR =
  `[${EDITOR_PANEL_ATTR}="${DEFAULT_CANVAS_PANEL_ID}"]` as const;

export type PanelZone = "left" | "right" | "top" | "bottom" | "center";

export type PanelType =
  | "palette"
  | "inspector"
  | "layers"
  | "canvas"
  | "properties"
  | "theme"
  | "assets"
  | "routes"
  | "navigations"
  | "layouts"
  | "components"
  | "dom-layers"
  | "api"
  | "extensions"
  | "settings"
  | "custom";

export type PanelToolbarBuiltinAction = "add" | "delete" | "edit" | "refresh";

export interface PanelToolbarCustomAction {
  readonly id: ID;
  readonly label: string;
  readonly icon?: string;
  readonly title?: string;
}

export type PanelToolbarAction =
  | PanelToolbarBuiltinAction
  | PanelToolbarCustomAction;

export interface PanelToolbarConfig {
  /** false ise toolbar gösterilmez (canvas hariç varsayılan kapalı) */
  readonly enabled?: boolean;
  /** Varsayılan aksiyonları override eder */
  readonly actions?: readonly PanelToolbarAction[];
  /** Gizlenecek varsayılan aksiyonlar */
  readonly hidden?: readonly PanelToolbarBuiltinAction[];
  /** Özel toolbar mount noktası (ör. "#pages-toolbar") */
  readonly container?: HTMLElement | string;
}

/** Constructor'da bildirilen panel — Page gibi düz, zone bilgisi içerir */
export interface EditorPanelInput {
  readonly id: ID;
  readonly type: PanelType;
  readonly zone: PanelZone;
  readonly title?: string;
  readonly icon?: string;
  readonly order?: number;
  readonly defaultVisible?: boolean;
  readonly defaultSize?: number;
  /** Özel mount hedefi (ör. "#blocks"); verilmezse varsayılan shell içinde otomatik oluşturulur */
  readonly container?: HTMLElement | string;
  readonly collapsible?: boolean;
  /** Panel başlık toolbar'ı; verilmezse panel tipine göre varsayılan aksiyonlar */
  readonly toolbar?: boolean | PanelToolbarConfig;
}

/** Tam config — zone override'ları ile (opsiyonel) */
export interface EditorPanelsConfig {
  readonly id?: ID;
  readonly name?: string;
  readonly items: readonly EditorPanelInput[];
  readonly zones?: Readonly<Partial<Record<PanelZone, EditorPanelZoneOptions>>>;
}

export interface EditorPanelZoneOptions {
  readonly defaultSize?: number;
  readonly collapsible?: boolean;
  readonly minSize?: number;
  readonly maxSize?: number;
}

export interface EditorPanel {
  readonly id: ID;
  readonly type: PanelType;
  readonly title?: string;
  readonly icon?: string;
  readonly order?: number;
  readonly defaultVisible?: boolean;
  readonly container?: HTMLElement | string;
  readonly toolbar?: PanelToolbarConfig;
}

export interface EditorPanelZone {
  readonly panels: readonly ID[];
  readonly defaultSize?: number;
  readonly collapsible?: boolean;
  readonly minSize?: number;
  readonly maxSize?: number;
}

export interface EditorPanelLayout {
  readonly id: ID;
  readonly name: string;
  readonly panels: readonly EditorPanel[];
  readonly zones: Readonly<Partial<Record<PanelZone, EditorPanelZone>>>;
}

export interface EditorPanelRuntime {
  readonly visible: boolean;
  readonly size?: number;
  readonly collapsed?: boolean;
}

export interface EditorPanelState {
  readonly layoutId: ID;
  readonly activePanelByZone: Readonly<Partial<Record<PanelZone, ID>>>;
  readonly panels: Readonly<Record<ID, EditorPanelRuntime>>;
}

export const DEFAULT_EDITOR_PANEL_LAYOUT: EditorPanelLayout = {
  id: "default",
  name: "Default",
  panels: [
    {
      id: "palette",
      type: "palette",
      title: "Blocks",
      defaultVisible: true,
      order: 0,
    },
    {
      id: "layers",
      type: "layers",
      title: "Pages",
      defaultVisible: true,
      order: 1,
    },
    {
      id: "canvas",
      type: "canvas",
      title: "Canvas",
      defaultVisible: true,
      order: 0,
    },
    {
      id: "properties",
      type: "properties",
      title: "Özellikler",
      defaultVisible: true,
      order: 0,
    },
    {
      id: "theme",
      type: "theme",
      title: "Tema",
      defaultVisible: true,
      order: 2,
    },
  ],
  zones: {
    left: { panels: ["palette", "layers", "theme"], defaultSize: 300, collapsible: true },
    center: { panels: ["canvas"] },
    right: { panels: ["properties"], defaultSize: 320, collapsible: true },
  },
};
