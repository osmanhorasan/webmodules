/**
 * @fileoverview Editör panel oluşturma, normalize ve state yönetimi
 * @module panel/controllers
 */
import type { ID } from "../../modules/common/index";
import type {
  EditorPanel,
  EditorPanelInput,
  EditorPanelLayout,
  EditorPanelRuntime,
  EditorPanelState,
  EditorPanelsConfig,
  EditorPanelZone,
  EditorPanelZoneOptions,
  PanelToolbarConfig,
  PanelZone,
} from "../../modules/panel/index";
import type {
  ValidationError,
  ValidationResult,
} from "../../modules/validation/index";

const PANEL_ZONES: readonly PanelZone[] = [
  "left",
  "right",
  "top",
  "bottom",
  "center",
];

function isPanelsConfig(
  input: EditorPanelsConfig | readonly EditorPanelInput[],
): input is EditorPanelsConfig {
  return !Array.isArray(input) && "items" in input;
}

function sortByOrder(items: readonly EditorPanelInput[]): EditorPanelInput[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function normalizeToolbar(
  toolbar: boolean | PanelToolbarConfig | undefined,
): PanelToolbarConfig | undefined {
  if (toolbar === undefined || toolbar === true) {
    return { enabled: true };
  }
  if (toolbar === false) {
    return { enabled: false };
  }
  return toolbar;
}

function toPanel(input: EditorPanelInput): EditorPanel {
  return {
    id: input.id,
    type: input.type,
    title: input.title,
    icon: input.icon,
    order: input.order,
    defaultVisible: input.defaultVisible,
    container: input.container,
    toolbar: normalizeToolbar(input.toolbar),
  };
}

function buildZone(
  zone: PanelZone,
  items: readonly EditorPanelInput[],
  overrides?: EditorPanelZoneOptions,
): EditorPanelZone {
  const sorted = sortByOrder(items);
  const first = sorted[0];

  return {
    panels: sorted.map((item) => item.id),
    defaultSize: overrides?.defaultSize ?? first?.defaultSize,
    collapsible: overrides?.collapsible ?? first?.collapsible,
    minSize: overrides?.minSize,
    maxSize: overrides?.maxSize,
  };
}

export namespace PanelControllers {
  export function fromConfig(
    input: EditorPanelsConfig | readonly EditorPanelInput[],
  ): EditorPanelLayout {
    const config: EditorPanelsConfig = isPanelsConfig(input)
      ? input
      : { items: input };

    const grouped = new Map<PanelZone, EditorPanelInput[]>();
    for (const item of config.items) {
      const list = grouped.get(item.zone) ?? [];
      list.push(item);
      grouped.set(item.zone, list);
    }

    const zones = {} as Partial<Record<PanelZone, EditorPanelZone>>;
    for (const zone of PANEL_ZONES) {
      const items = grouped.get(zone);
      if (!items?.length) continue;
      zones[zone] = buildZone(zone, items, config.zones?.[zone]);
    }

    const layout: EditorPanelLayout = {
      id: config.id ?? "custom",
      name: config.name ?? "Custom",
      panels: sortByOrder(config.items).map(toPanel),
      zones,
    };

    const validation = validate(layout);
    if (!validation.valid) {
      const message = validation.errors.map((e) => e.message).join("; ");
      throw new Error(`Geçersiz panel yapılandırması: ${message}`);
    }

    return layout;
  }

  export function create(
    id: ID,
    name: string,
    panels: readonly EditorPanel[],
    zones: Readonly<Partial<Record<PanelZone, EditorPanelZone>>>,
  ): EditorPanelLayout {
    return { id, name, panels, zones };
  }

  export function validate(layout: EditorPanelLayout): ValidationResult {
    const errors: ValidationError[] = [];

    if (!layout.id) {
      errors.push({
        field: "id",
        message: "Panel layout ID is required",
        code: "REQUIRED",
      });
    }

    if (!layout.name) {
      errors.push({
        field: "name",
        message: "Panel layout name is required",
        code: "REQUIRED",
      });
    }

    if (!layout.panels?.length) {
      errors.push({
        field: "panels",
        message: "Panel layout must define at least one panel",
        code: "REQUIRED",
      });
    }

    const panelIds = new Set<ID>();
    for (const panel of layout.panels ?? []) {
      if (panelIds.has(panel.id)) {
        errors.push({
          field: `panels.${panel.id}`,
          message: `Duplicate panel ID: ${panel.id}`,
          code: "DUPLICATE",
        });
      }
      panelIds.add(panel.id);
    }

    const hasCanvas = layout.panels.some((panel) => panel.type === "canvas");
    if (!hasCanvas) {
      errors.push({
        field: "panels",
        message: "Panel layout must include a canvas panel",
        code: "REQUIRED",
      });
    }

    for (const [zone, zoneConfig] of Object.entries(layout.zones ?? {})) {
      for (const panelId of zoneConfig.panels) {
        if (!panelIds.has(panelId)) {
          errors.push({
            field: `zones.${zone}`,
            message: `Zone references unknown panel: ${panelId}`,
            code: "INVALID",
          });
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function createState(layout: EditorPanelLayout): EditorPanelState {
    const panels: Record<ID, EditorPanelRuntime> = {};
    const activePanelByZone: Partial<Record<PanelZone, ID>> = {};

    for (const panel of layout.panels) {
      let size: number | undefined;
      for (const zoneConfig of Object.values(layout.zones)) {
        if (zoneConfig.panels.includes(panel.id)) {
          size = zoneConfig.defaultSize;
          break;
        }
      }

      panels[panel.id] = {
        visible: panel.defaultVisible ?? true,
        size,
        collapsed: false,
      };
    }

    for (const [zone, zoneConfig] of Object.entries(layout.zones) as [
      PanelZone,
      EditorPanelZone,
    ][]) {
      if (zoneConfig.panels.length > 0) {
        activePanelByZone[zone] = zoneConfig.panels[0];
      }
    }

    return {
      layoutId: layout.id,
      activePanelByZone,
      panels,
    };
  }

  export function togglePanel(
    state: EditorPanelState,
    panelId: ID,
  ): EditorPanelState {
    const current = state.panels[panelId];
    if (!current) {
      throw new Error(`Panel bulunamadı: ${panelId}`);
    }

    return setPanelVisible(state, panelId, !current.visible);
  }

  export function setPanelVisible(
    state: EditorPanelState,
    panelId: ID,
    visible: boolean,
  ): EditorPanelState {
    const current = state.panels[panelId];
    if (!current) {
      throw new Error(`Panel bulunamadı: ${panelId}`);
    }

    return {
      ...state,
      panels: {
        ...state.panels,
        [panelId]: { ...current, visible },
      },
    };
  }

  export function resizePanel(
    state: EditorPanelState,
    panelId: ID,
    size: number,
  ): EditorPanelState {
    const current = state.panels[panelId];
    if (!current) {
      throw new Error(`Panel bulunamadı: ${panelId}`);
    }

    return {
      ...state,
      panels: {
        ...state.panels,
        [panelId]: { ...current, size },
      },
    };
  }

  export function setActivePanel(
    state: EditorPanelState,
    zone: PanelZone,
    panelId: ID,
  ): EditorPanelState {
    if (!state.panels[panelId]) {
      throw new Error(`Panel bulunamadı: ${panelId}`);
    }

    return {
      ...state,
      activePanelByZone: {
        ...state.activePanelByZone,
        [zone]: panelId,
      },
    };
  }

  export function collapseZone(
    state: EditorPanelState,
    zone: PanelZone,
    collapsed: boolean,
    layout: EditorPanelLayout,
  ): EditorPanelState {
    const zoneConfig = layout.zones[zone];
    if (!zoneConfig) {
      throw new Error(`Zone bulunamadı: ${zone}`);
    }

    const nextPanels = { ...state.panels };
    for (const panelId of zoneConfig.panels) {
      const current = nextPanels[panelId];
      if (current) {
        nextPanels[panelId] = { ...current, collapsed };
      }
    }

    return { ...state, panels: nextPanels };
  }

  export function addPanel(
    layout: EditorPanelLayout,
    input: EditorPanelInput,
  ): EditorPanelLayout {
    if (layout.panels.some((panel) => panel.id === input.id)) {
      throw new Error(`Panel zaten mevcut: ${input.id}`);
    }

    const panel = toPanel(input);
    const zones = { ...layout.zones };
    const existingZone = zones[input.zone];

    if (existingZone) {
      const zoneInputs = sortByOrder([
        ...existingZone.panels.map((id) => {
          const existing = layout.panels.find((p) => p.id === id)!;
          return {
            id: existing.id,
            type: existing.type,
            zone: input.zone,
            order: existing.order,
          } satisfies EditorPanelInput;
        }),
        input,
      ]);

      zones[input.zone] = {
        ...existingZone,
        panels: zoneInputs.map((item) => item.id),
        defaultSize: existingZone.defaultSize ?? input.defaultSize,
        collapsible: existingZone.collapsible ?? input.collapsible,
      };
    } else {
      zones[input.zone] = buildZone(input.zone, [input]);
    }

    const next: EditorPanelLayout = {
      ...layout,
      panels: [...layout.panels, panel].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0),
      ),
      zones,
    };

    const validation = validate(next);
    if (!validation.valid) {
      const message = validation.errors.map((e) => e.message).join("; ");
      throw new Error(`Geçersiz panel yapılandırması: ${message}`);
    }

    return next;
  }

  export function updatePanel(
    layout: EditorPanelLayout,
    panelId: ID,
    patch: Partial<EditorPanelInput>,
  ): EditorPanelLayout {
    const index = layout.panels.findIndex((panel) => panel.id === panelId);
    if (index === -1) {
      throw new Error(`Panel bulunamadı: ${panelId}`);
    }

    const currentZone = findPanelZone(layout, panelId);
    const nextZone = patch.zone ?? currentZone;
    if (!nextZone) {
      throw new Error(`Panel zone bulunamadı: ${panelId}`);
    }

    const current = layout.panels[index];
    const updatedInput: EditorPanelInput = {
      id: panelId,
      type: patch.type ?? current.type,
      zone: nextZone,
      title: patch.title ?? current.title,
      icon: patch.icon ?? current.icon,
      order: patch.order ?? current.order,
      defaultVisible: patch.defaultVisible ?? current.defaultVisible,
      container: patch.container ?? current.container,
      defaultSize: patch.defaultSize,
      collapsible: patch.collapsible,
    };

    let zones = { ...layout.zones };

    if (currentZone && currentZone !== nextZone) {
      const fromZone = zones[currentZone];
      if (fromZone) {
        const remaining = fromZone.panels.filter((id) => id !== panelId);
        if (remaining.length) {
          zones[currentZone] = { ...fromZone, panels: remaining };
        } else {
          delete zones[currentZone];
        }
      }

      const toZone = zones[nextZone];
      zones[nextZone] = toZone
        ? { ...toZone, panels: [...toZone.panels, panelId] }
        : buildZone(nextZone, [updatedInput]);
    }

    const zoneConfig = zones[nextZone];
    if (zoneConfig) {
      const zoneInputs = sortByOrder(
        zoneConfig.panels.map((id) => {
          if (id === panelId) return updatedInput;
          const existing = layout.panels.find((p) => p.id === id)!;
          return {
            id: existing.id,
            type: existing.type,
            zone: nextZone,
            order: existing.order,
          } satisfies EditorPanelInput;
        }),
      );

      zones[nextZone] = {
        ...zoneConfig,
        panels: zoneInputs.map((item) => item.id),
      };
    }

    const panels = layout.panels.map((panel) =>
      panel.id === panelId ? toPanel(updatedInput) : panel,
    );

    const next: EditorPanelLayout = { ...layout, panels, zones };
    const validation = validate(next);
    if (!validation.valid) {
      const message = validation.errors.map((e) => e.message).join("; ");
      throw new Error(`Geçersiz panel yapılandırması: ${message}`);
    }

    return next;
  }

  export function removePanel(
    layout: EditorPanelLayout,
    panelId: ID,
  ): EditorPanelLayout {
    const panel = layout.panels.find((p) => p.id === panelId);
    if (!panel) {
      throw new Error(`Panel bulunamadı: ${panelId}`);
    }

    if (panel.type === "canvas") {
      throw new Error("Canvas paneli silinemez");
    }

    const zones = { ...layout.zones };
    for (const [zone, zoneConfig] of Object.entries(zones) as [
      PanelZone,
      EditorPanelZone,
    ][]) {
      if (!zoneConfig.panels.includes(panelId)) continue;

      const remaining = zoneConfig.panels.filter((id) => id !== panelId);
      if (remaining.length) {
        zones[zone] = { ...zoneConfig, panels: remaining };
      } else {
        delete zones[zone];
      }
    }

    const next: EditorPanelLayout = {
      ...layout,
      panels: layout.panels.filter((p) => p.id !== panelId),
      zones,
    };

    const validation = validate(next);
    if (!validation.valid) {
      const message = validation.errors.map((e) => e.message).join("; ");
      throw new Error(`Geçersiz panel yapılandırması: ${message}`);
    }

    return next;
  }
}

function findPanelZone(
  layout: EditorPanelLayout,
  panelId: ID,
): PanelZone | undefined {
  for (const [zone, zoneConfig] of Object.entries(layout.zones) as [
    PanelZone,
    EditorPanelZone,
  ][]) {
    if (zoneConfig.panels.includes(panelId)) {
      return zone;
    }
  }
  return undefined;
}

export function createPanelLayout(
  id: ID,
  name: string,
  panels: readonly EditorPanel[],
  zones: Readonly<Partial<Record<PanelZone, EditorPanelZone>>>,
): EditorPanelLayout {
  return PanelControllers.create(id, name, panels, zones);
}
