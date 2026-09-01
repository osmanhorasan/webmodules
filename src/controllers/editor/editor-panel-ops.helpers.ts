/**
 * @fileoverview Panel layout/state kopyalama ve sol panel edit-modu hatırlatması
 * @module editor/panel-ops
 */
import type { ID } from "../../modules/common/index";
import type {
  EditorPanelLayout,
  EditorPanelState,
} from "../../modules/panel/index";

export function clonePanelLayout(
  layout: EditorPanelLayout,
): EditorPanelLayout {
  return {
    ...layout,
    panels: [...layout.panels],
    zones: { ...layout.zones },
  };
}

export function clonePanelState(state: EditorPanelState): EditorPanelState {
  return {
    ...state,
    activePanelByZone: { ...state.activePanelByZone },
    panels: { ...state.panels },
  };
}

/** Bloklar paneline geçmeden önceki sol sekmeyi sakla (aynı sekme ise yok say). */
export function rememberLeftPanelBeforeEdit(
  currentLeft: ID | undefined,
  blocksPanelId: ID,
): ID | undefined {
  if (currentLeft && currentLeft !== blocksPanelId) {
    return currentLeft;
  }
  return undefined;
}

export function resolveLeftPanelRestore(
  savedId: ID | undefined,
  panels: EditorPanelState["panels"],
): ID | undefined {
  if (!savedId || !panels[savedId]) {
    return undefined;
  }
  return savedId;
}
