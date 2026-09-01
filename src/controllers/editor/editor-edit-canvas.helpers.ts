/**
 * @fileoverview Layout / component edit workspace hazırlığı
 * @module editor/edit-canvas
 */
import type { ID } from "../../modules/common/index";
import type { InspectorContext } from "../../modules/editor/editor.types";
import type { EditorPanelState } from "../../modules/panel/index";
import {
  rememberLeftPanelBeforeEdit,
  resolveLeftPanelRestore,
} from "./editor-panel-ops.helpers";
import {
  resolveEnterComponentEdit,
  resolveEnterLayoutEdit,
  type EditModeState,
} from "./editor-page-ops.helpers";

export interface BlocksWorkspacePlan {
  readonly remember?: ID;
  readonly activate: ID;
}

export function planBlocksWorkspace(
  currentLeft: ID | undefined,
  blocksPanelId: ID,
): BlocksWorkspacePlan {
  return {
    remember: rememberLeftPanelBeforeEdit(currentLeft, blocksPanelId),
    activate: blocksPanelId,
  };
}

export interface EditWorkspaceHost {
  setRememberedLeft(id: ID): void;
  activateLeftPanel(id: ID): void;
}

export function prepareEditWorkspaceWithBlocksPanel(
  host: EditWorkspaceHost,
  currentLeft: ID | undefined,
  blocksPanelId: ID,
): void {
  const plan = planBlocksWorkspace(currentLeft, blocksPanelId);
  if (plan.remember) {
    host.setRememberedLeft(plan.remember);
  }
  host.activateLeftPanel(plan.activate);
}

export interface EditChromeRefreshHost {
  refreshInspector(): void;
  refreshEmpty(): void;
}

export function refreshEditModeChrome(host: EditChromeRefreshHost): void {
  host.refreshInspector();
  host.refreshEmpty();
}

export function buildEnterLayoutEditState(
  flags: EditModeState,
  layoutId: ID,
): {
  layoutEditMode: ID;
  componentEditMode: undefined;
  selectedElement: undefined;
  inspectorContext: InspectorContext;
} {
  const cleared = resolveEnterLayoutEdit(flags, layoutId);
  return {
    layoutEditMode: cleared.layoutEditMode as ID,
    componentEditMode: undefined,
    selectedElement: undefined,
    inspectorContext: { type: "layout", id: layoutId },
  };
}

export function buildEnterComponentEditState(
  flags: EditModeState,
  componentId: ID,
): {
  componentEditMode: ID;
  layoutEditMode: undefined;
  selectedElement: undefined;
  inspectorContext: InspectorContext;
} {
  const cleared = resolveEnterComponentEdit(flags, componentId);
  return {
    componentEditMode: cleared.componentEditMode as ID,
    layoutEditMode: undefined,
    selectedElement: undefined,
    inspectorContext: { type: "component", id: componentId },
  };
}

export function restoreLeftPanelAfterEdit(
  savedId: ID | undefined,
  panels: EditorPanelState["panels"],
): ID | undefined {
  return resolveLeftPanelRestore(savedId, panels);
}
