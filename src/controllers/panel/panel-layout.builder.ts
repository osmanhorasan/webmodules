/**
 * @fileoverview ResolvedEditorUi'den varsayılan panel layout üretimi
 * @module panel/layout-builder
 */
import type { ResolvedEditorUi } from "../../modules/editor/editor.types";
import type { ID } from "../../modules/common/index";
import type { EditorPanel, EditorPanelLayout } from "../../modules/panel/index";

const PANEL_DEFS: Record<
  string,
  Omit<EditorPanel, "container"> & { zone: "left" | "right" | "center" | "top" }
> = {
  palette: {
    id: "palette",
    type: "palette",
    title: "Bloklar",
    zone: "left",
    order: 0,
    toolbar: {
      actions: [
        {
          id: "import-html",
          label: "HTML İçe Aktar",
          title: "HTML'den component içe aktar",
          icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.5h7l3 3V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><path d="M10 2.5V5.5H13M5 8.5h6M5 11h4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`,
        },
        "add",
        "refresh",
      ],
    },
  },
  assets: { id: "assets", type: "assets", title: "Medya", zone: "left", order: 1 },
  layouts: { id: "layouts", type: "layouts", title: "Layout", zone: "left", order: 2 },
  components: {
    id: "components",
    type: "components",
    title: "Bileşenler",
    zone: "left",
    order: 3,
    toolbar: {
      actions: [
        "add",
        {
          id: "import-html",
          label: "HTML İçe Aktar",
          title: "HTML'den component içe aktar",
          icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.5h7l3 3V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><path d="M10 2.5V5.5H13M5 8.5h6M5 11h4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`,
        },
        "edit",
        "delete",
      ],
    },
  },
  domLayers: {
    id: "dom-layers",
    type: "dom-layers",
    title: "Katmanlar",
    zone: "left",
    order: 4,
    toolbar: { actions: ["refresh"] },
  },
  layers: {
    id: "layers",
    type: "layers",
    title: "Sayfalar",
    zone: "left",
    order: 5,
    toolbar: {
      actions: [
        "add",
        {
          id: "folder",
          label: "Klasör",
          title: "Klasör oluştur",
          icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5A1.5 1.5 0 0 1 3.5 3H6l1.5 1.5H12.5A1.5 1.5 0 0 1 14 6v6.5A1.5 1.5 0 0 1 12.5 14h-9A1.5 1.5 0 0 1 2 12.5V4.5z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>`,
        },
        "edit",
        "delete",
      ],
    },
  },
  routes: { id: "routes", type: "routes", title: "Rotalar", zone: "left", order: 6 },
  navigations: {
    id: "navigations",
    type: "navigations",
    title: "Navigasyon",
    zone: "left",
    order: 7,
  },
  theme: { id: "theme", type: "theme", title: "Tema", zone: "left", order: 8 },
  extensions: {
    id: "extensions",
    type: "extensions",
    title: "Eklentiler",
    zone: "left",
    order: 9,
    toolbar: { actions: ["refresh"] },
  },
  canvas: { id: "canvas", type: "canvas", title: "Canvas", zone: "center", order: 0 },
  properties: {
    id: "properties",
    type: "properties",
    title: "Özellikler",
    zone: "right",
    order: 0,
  },
  api: { id: "api", type: "api", title: "API", zone: "right", order: 1, toolbar: { actions: ["add", "delete", "refresh"] } },
};

function panelEnabled(ui: ResolvedEditorUi, key: keyof typeof PANEL_DEFS): boolean {
  switch (key) {
    case "palette":
      return ui.blocks !== null;
    case "assets":
      return ui.assets !== null;
    case "layouts":
      return ui.layouts !== null;
    case "components":
      return ui.components !== null;
    case "domLayers":
      // Katmanlar artık Sayfalar paneli içinde; ayrı sekme yok
      return false;
    case "layers":
      return ui.pages !== null;
    case "routes":
      return ui.routes !== null;
    case "navigations":
      return ui.navigations !== null;
    case "theme":
      return ui.theme !== null;
    case "extensions":
      return ui.extensions !== null;
    case "canvas":
      return true;
    case "properties":
      return ui.properties !== null;
    case "api":
      return ui.api !== null;
    default:
      return false;
  }
}

function resolvePanelId(
  ui: ResolvedEditorUi,
  key: string,
  fallback: ID,
): ID {
  const map: Record<string, { panelId?: ID } | null | undefined> = {
    palette: ui.blocks,
    assets: ui.assets,
    layouts: ui.layouts,
    components: ui.components,
    layers: ui.pages,
    routes: ui.routes,
    navigations: ui.navigations,
    theme: ui.theme,
    extensions: ui.extensions,
    properties: ui.properties,
    api: ui.api,
  };
  return map[key]?.panelId ?? fallback;
}

export function buildDefaultPanelLayout(ui: ResolvedEditorUi): EditorPanelLayout {
  const leftOrder: (keyof typeof PANEL_DEFS)[] = [
    "palette",
    "assets",
    "layouts",
    "components",
    "layers",
    "routes",
    "navigations",
    "theme",
    "extensions",
  ];

  const panels: EditorPanel[] = [];
  const leftPanels: ID[] = [];
  const rightPanels: ID[] = [];
  const seenLeftPanelIds = new Set<ID>();
  for (const key of leftOrder) {
    if (!panelEnabled(ui, key)) continue;
    const def = PANEL_DEFS[key]!;
    const panelId = resolvePanelId(ui, key, def.id);
    if (seenLeftPanelIds.has(panelId)) continue;
    seenLeftPanelIds.add(panelId);
    panels.push({ ...def, id: panelId });
    leftPanels.push(panelId);
  }

  if (panelEnabled(ui, "canvas")) {
    panels.push({ ...PANEL_DEFS.canvas! });
  }

  if (panelEnabled(ui, "properties")) {
    const def = PANEL_DEFS.properties!;
    panels.push({ ...def, id: resolvePanelId(ui, "properties", def.id) });
    rightPanels.push(resolvePanelId(ui, "properties", def.id));
  }

  if (panelEnabled(ui, "api")) {
    const def = PANEL_DEFS.api!;
    panels.push({ ...def, id: resolvePanelId(ui, "api", def.id) });
    rightPanels.push(resolvePanelId(ui, "api", def.id));
  }

  return {
    id: "default",
    name: "Default",
    panels,
    zones: {
      ...(leftPanels.length > 0
        ? { left: { panels: leftPanels, defaultSize: 300, collapsible: true } }
        : {}),
      center: { panels: ["canvas"] },
      ...(rightPanels.length > 0
        ? { right: { panels: rightPanels, defaultSize: 320, collapsible: true } }
        : {}),
    },
  };
}

/** Sol rail grupları: Tasarım | Yapı */
export function getLeftRailGroups(panelIds: readonly ID[]): readonly (readonly ID[])[] {
  const design = new Set([
    "palette",
    "assets",
    "layouts",
    "components",
    "theme",
    "extensions",
  ]);
  const structure = new Set(["layers", "routes", "navigations"]);

  const groupA = panelIds.filter((id) => design.has(id));
  const groupB = panelIds.filter((id) => structure.has(id));

  const groups: ID[][] = [];
  if (groupA.length > 0) groups.push(groupA);
  if (groupB.length > 0) groups.push(groupB);

  const known = new Set([...groupA, ...groupB]);
  const rest = panelIds.filter((id) => !known.has(id));
  if (rest.length > 0) groups.push(rest);

  return groups.length > 0 ? groups : [panelIds];
}
