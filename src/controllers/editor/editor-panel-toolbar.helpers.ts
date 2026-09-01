/**
 * @fileoverview Panel toolbar type+action → komut eşlemesi
 * @module editor/panel-toolbar
 */

export type PanelToolbarCommand =
  | "page-folder-add"
  | "page-add"
  | "page-delete"
  | "page-edit"
  | "page-refresh"
  | "theme-add"
  | "theme-refresh"
  | "properties-edit"
  | "properties-refresh"
  | "palette-import-html"
  | "palette-add"
  | "palette-refresh"
  | "assets-add"
  | "assets-delete"
  | "assets-edit"
  | "assets-refresh"
  | "layouts-add"
  | "layouts-delete"
  | "layouts-edit"
  | "layouts-refresh"
  | "routes-add"
  | "routes-delete"
  | "routes-edit"
  | "routes-refresh"
  | "navigations-add"
  | "navigations-delete"
  | "navigations-edit"
  | "navigations-refresh"
  | "components-import-html"
  | "components-add"
  | "components-delete"
  | "components-edit"
  | "components-refresh"
  | "api-add"
  | "api-edit"
  | "api-delete"
  | "api-refresh";

const COMMANDS: Readonly<Record<string, PanelToolbarCommand>> = {
  "layers:folder": "page-folder-add",
  "layers:add": "page-add",
  "layers:delete": "page-delete",
  "layers:edit": "page-edit",
  "layers:refresh": "page-refresh",
  "theme:add": "theme-add",
  "theme:refresh": "theme-refresh",
  "properties:edit": "properties-edit",
  "properties:refresh": "properties-refresh",
  "inspector:edit": "properties-edit",
  "inspector:refresh": "properties-refresh",
  "palette:import-html": "palette-import-html",
  "palette:add": "palette-add",
  "palette:refresh": "palette-refresh",
  "assets:add": "assets-add",
  "assets:delete": "assets-delete",
  "assets:edit": "assets-edit",
  "assets:refresh": "assets-refresh",
  "layouts:add": "layouts-add",
  "layouts:delete": "layouts-delete",
  "layouts:edit": "layouts-edit",
  "layouts:refresh": "layouts-refresh",
  "routes:add": "routes-add",
  "routes:delete": "routes-delete",
  "routes:edit": "routes-edit",
  "routes:refresh": "routes-refresh",
  "navigations:add": "navigations-add",
  "navigations:delete": "navigations-delete",
  "navigations:edit": "navigations-edit",
  "navigations:refresh": "navigations-refresh",
  "components:import-html": "components-import-html",
  "components:add": "components-add",
  "components:delete": "components-delete",
  "components:edit": "components-edit",
  "components:refresh": "components-refresh",
  "api:add": "api-add",
  "api:edit": "api-edit",
  "api:delete": "api-delete",
  "api:refresh": "api-refresh",
};

export function resolvePanelToolbarCommand(
  panelType: string,
  action: string,
): PanelToolbarCommand | undefined {
  return COMMANDS[`${panelType}:${action}`];
}

/** Toolbar komutunu host sarmalayıcılara dağıtır; Editor yalnızca bağlar. */
export type PanelToolbarCommandHost = Record<PanelToolbarCommand, () => void>;

export function dispatchPanelToolbarCommand(
  command: PanelToolbarCommand,
  host: PanelToolbarCommandHost,
): void {
  host[command]();
}
