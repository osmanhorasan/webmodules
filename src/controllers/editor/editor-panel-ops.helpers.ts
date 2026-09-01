/**
 * @fileoverview Panel layout/state kopyalama ve sol panel edit-modu hatırlatması
 * @module editor/panel-ops
 */
import type { ID } from "../../modules/common/index";
import type {
  EditorPanelLayout,
  EditorPanelState,
  PanelType,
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

export function applyPanelContainersToLayout(
  layout: EditorPanelLayout,
  containers: Readonly<Partial<Record<ID, HTMLElement>>>,
): EditorPanelLayout {
  const panels = layout.panels.map((panel) => ({
    ...panel,
    container: containers[panel.id] ?? panel.container,
  }));
  return { ...layout, panels };
}

export function resolvePanelIdByType(
  layout: EditorPanelLayout,
  type: PanelType,
  fallback: ID,
): ID {
  return layout.panels.find((panel) => panel.type === type)?.id ?? fallback;
}

export function resolvePagePropertiesPanelId(layout: EditorPanelLayout): ID {
  return (
    layout.panels.find((panel) => panel.type === "properties")?.id ??
    layout.panels.find((panel) => panel.type === "inspector")?.id ??
    ("properties" as ID)
  );
}

export function shouldMountZoneRail(
  zoneEl: HTMLElement | null,
  panelIds: readonly ID[],
): boolean {
  return Boolean(zoneEl && panelIds.length > 1);
}
