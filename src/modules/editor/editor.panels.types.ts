/**
 * @fileoverview Editör panel (toolbar, sidebar, canvas vb.) tip tanımları.
 * @module editor/panels
 *
 * Ne iş yapar?
 * Editör kabuğundaki panel rollerini, yapılandırmasını ve çalışma anı durumunu tanımlar.
 *
 * Nerede kullanılır?
 * - controllers/editor/editor.panels.controllers.ts — panel DOM kabuğu
 * - controllers/editor/editor.controllers.ts — Editor entegrasyonu
 */
import type { ID } from "../common/core.types";

export type EditorPanelRole =
  | "toolbar"
  | "sidebar-left"
  | "sidebar-right"
  | "canvas"
  | "properties"
  | "footer"
  | "statusbar";

export type EditorPanelsLayout = "default" | "compact" | "custom";

export interface EditorPanelDefinition {
  readonly id: ID;
  readonly role: EditorPanelRole;
  readonly label?: string;
  readonly visible?: boolean;
  readonly collapsible?: boolean;
  readonly collapsed?: boolean;
  readonly order?: number;
  readonly width?: string;
  readonly height?: string;
  readonly className?: string;
}

export interface EditorPanelsConfig {
  readonly enabled?: boolean;
  readonly layout?: EditorPanelsLayout;
  readonly panels?: readonly EditorPanelDefinition[];
  readonly className?: string;
}

export interface EditorPanelInstance {
  readonly id: ID;
  readonly role: EditorPanelRole;
  readonly element: HTMLElement;
  readonly content: HTMLElement;
  readonly visible: boolean;
  readonly collapsed: boolean;
}

export interface EditorPanelsState {
  readonly mounted: boolean;
  readonly root: HTMLElement | null;
  readonly panels: Readonly<Record<ID, EditorPanelInstance>>;
}

export const DEFAULT_EDITOR_PANEL_DEFINITIONS: readonly EditorPanelDefinition[] = [
  {
    id: "toolbar",
    role: "toolbar",
    label: "Toolbar",
    visible: true,
    order: 0,
    height: "48px",
  },
  {
    id: "sidebar-left",
    role: "sidebar-left",
    label: "Sidebar",
    visible: true,
    collapsible: true,
    order: 1,
    width: "280px",
  },
  {
    id: "canvas",
    role: "canvas",
    label: "Canvas",
    visible: true,
    order: 2,
  },
  {
    id: "properties",
    role: "properties",
    label: "Properties",
    visible: true,
    collapsible: true,
    order: 3,
    width: "320px",
  },
  {
    id: "statusbar",
    role: "statusbar",
    label: "Status",
    visible: true,
    order: 4,
    height: "28px",
  },
] as const;

export const COMPACT_EDITOR_PANEL_DEFINITIONS: readonly EditorPanelDefinition[] = [
  {
    id: "toolbar",
    role: "toolbar",
    label: "Toolbar",
    visible: true,
    order: 0,
    height: "48px",
  },
  {
    id: "canvas",
    role: "canvas",
    label: "Canvas",
    visible: true,
    order: 1,
  },
] as const;
