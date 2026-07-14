/**
 * @fileoverview Extension contribute mount / unmount (panel, toolbar, blocks)
 * @module extension/contribution-host
 */
import type { ID } from "../../modules/common/index";
import type { BlockManagerBlockInput } from "../../modules/block/block.config.types";
import type { ElementCategory } from "../../modules/element/index";
import {
  EDITOR_PANEL_ATTR,
  type EditorPanel,
} from "../../modules/panel/index";
import {
  EDITOR_PANEL_BODY_CLASS,
  EDITOR_PANEL_CLASS,
  EDITOR_PANEL_HEADER_CLASS,
  EDITOR_PANEL_TITLE_CLASS,
} from "../panel/panel.shell";
import {
  ZONE_RAIL_BTN_ACTIVE_CLASS,
  ZONE_RAIL_BTN_CLASS,
  ZONE_RAIL_CONTENT_CLASS,
  ZONE_RAIL_NAV_CLASS,
  ZONE_RAIL_PANEL_CLASS,
} from "../panel/panel-zone-rail.controllers";
import type { ActiveExtensionRuntime } from "./extension-context.helpers";

const EXTENSION_PANEL_ATTR = "data-wm-extension-panel";
const EXTENSION_RAIL_ATTR = "data-wm-extension-rail";

export interface ExtensionContributionHostApi {
  registerPanelToolbarAction(
    panelId: ID,
    actionId: ID,
    handler: () => void,
  ): void;
  unregisterPanelToolbarAction?(panelId: ID, actionId: ID): void;
  setActivePanel?(zone: "left" | "right", panelId: ID): void;
  onExtensionBlocksChanged(blocks: readonly BlockManagerBlockInput[]): void;
}

const mountedByExtension = new Map<string, () => void>();
const extensionBlockByExt = new Map<string, BlockManagerBlockInput[]>();

function pluginIconSvg(): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.9 7.1 18.2l.9-5.5-4-3.9L9.5 8 12 3z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}

function ensurePanelShell(
  doc: Document,
  panelId: string,
  title: string,
): { panel: HTMLElement; body: HTMLElement } {
  const panel = doc.createElement("div");
  panel.className = EDITOR_PANEL_CLASS;
  panel.setAttribute(EDITOR_PANEL_ATTR, panelId);
  panel.setAttribute(EXTENSION_PANEL_ATTR, "true");

  const header = doc.createElement("div");
  header.className = EDITOR_PANEL_HEADER_CLASS;
  const titleEl = doc.createElement("div");
  titleEl.className = EDITOR_PANEL_TITLE_CLASS;
  titleEl.textContent = title;
  header.appendChild(titleEl);

  const body = doc.createElement("div");
  body.className = EDITOR_PANEL_BODY_CLASS;

  panel.append(header, body);
  return { panel, body };
}

function mountExtensionPanelDom(
  root: HTMLElement,
  zone: "left" | "right",
  panelId: string,
  title: string,
  icon?: string,
): { panel: HTMLElement; body: HTMLElement; dispose: () => void } {
  const doc = root.ownerDocument;
  const zoneEl = root.querySelector(
    `[data-wm-zone="${zone}"]`,
  ) as HTMLElement | null;
  if (!zoneEl) {
    throw new Error(`Panel zone bulunamadı: ${zone}`);
  }

  const content =
    (zoneEl.querySelector(`.${ZONE_RAIL_CONTENT_CLASS}`) as HTMLElement | null) ??
    zoneEl;
  const rail =
    (zoneEl.querySelector(`.${ZONE_RAIL_NAV_CLASS}`) as HTMLElement | null) ??
    null;

  const { panel, body } = ensurePanelShell(doc, panelId, title);
  content.appendChild(panel);

  let btn: HTMLButtonElement | null = null;
  if (rail) {
    btn = doc.createElement("button");
    btn.type = "button";
    btn.className = ZONE_RAIL_BTN_CLASS;
    btn.dataset.panelId = panelId;
    btn.setAttribute(EXTENSION_RAIL_ATTR, "true");
    btn.title = title;
    btn.setAttribute("aria-label", title);
    btn.innerHTML = icon || pluginIconSvg();
    btn.addEventListener("click", () => {
      for (const el of content.querySelectorAll<HTMLElement>(
        `[${EDITOR_PANEL_ATTR}]`,
      )) {
        el.classList.toggle(
          ZONE_RAIL_PANEL_CLASS,
          el.getAttribute(EDITOR_PANEL_ATTR) === panelId,
        );
      }
      for (const b of rail.querySelectorAll<HTMLButtonElement>(
        `.${ZONE_RAIL_BTN_CLASS}`,
      )) {
        const active = b.dataset.panelId === panelId;
        b.classList.toggle(ZONE_RAIL_BTN_ACTIVE_CLASS, active);
        b.setAttribute("aria-pressed", String(active));
      }
    });
    rail.appendChild(btn);
  }

  return {
    panel,
    body,
    dispose: () => {
      panel.remove();
      btn?.remove();
    },
  };
}

/** Aktif runtime contributes'larını host editöre uygular */
export function applyExtensionContributions(
  root: HTMLElement,
  runtime: ActiveExtensionRuntime,
  host: ExtensionContributionHostApi,
): void {
  clearExtensionContributions(runtime.manifest.id, host);

  const disposers: Array<() => void> = [];
  const extensionId = runtime.manifest.id;

  for (const def of runtime.panels) {
    const zone = def.zone ?? "left";
    const panelId = String(def.id);
    try {
      const mounted = mountExtensionPanelDom(
        root,
        zone,
        panelId,
        def.title,
        def.icon,
      );
      const unmount = def.mount(mounted.body);
      disposers.push(() => {
        try {
          unmount?.();
        } catch {
          /* ignore */
        }
        mounted.dispose();
      });
    } catch (error) {
      console.warn(
        `[extension:${extensionId}] panel mount failed: ${panelId}`,
        error,
      );
    }
  }

  for (const action of runtime.toolbarActions) {
    host.registerPanelToolbarAction(
      action.panelId,
      action.actionId,
      () => action.onClick(),
    );
    disposers.push(() => {
      host.unregisterPanelToolbarAction?.(action.panelId, action.actionId);
    });
  }

  const blocks: BlockManagerBlockInput[] = runtime.blockFactories.map((f) => {
    let created: unknown;
    try {
      created = f.create();
    } catch {
      created = undefined;
    }
    const content =
      created && typeof created === "object" && "tag" in (created as object)
        ? (created as BlockManagerBlockInput["content"])
        : {
            tag: "div" as const,
            content: f.label,
            attributes: {
              "data-wm-extension-block": String(f.id),
            } as Record<string, unknown>,
          };
    const category = (f.category as ElementCategory | undefined) ?? "custom";
    return {
      id: f.id,
      label: f.label,
      category,
      icon: f.icon,
      content,
      extensionId,
    };
  });
  extensionBlockByExt.set(extensionId, blocks);
  host.onExtensionBlocksChanged(listAllExtensionBlocks());

  disposers.push(() => {
    extensionBlockByExt.delete(extensionId);
    host.onExtensionBlocksChanged(listAllExtensionBlocks());
  });

  mountedByExtension.set(extensionId, () => {
    for (const d of disposers.splice(0)) {
      try {
        d();
      } catch {
        /* ignore */
      }
    }
  });
}

export function clearExtensionContributions(
  extensionId: string,
  host?: ExtensionContributionHostApi,
): void {
  const dispose = mountedByExtension.get(extensionId);
  if (dispose) {
    dispose();
    mountedByExtension.delete(extensionId);
  } else {
    extensionBlockByExt.delete(extensionId);
    host?.onExtensionBlocksChanged(listAllExtensionBlocks());
  }
}

export function clearAllExtensionContributions(
  host?: ExtensionContributionHostApi,
): void {
  for (const id of [...mountedByExtension.keys()]) {
    clearExtensionContributions(id, host);
  }
  extensionBlockByExt.clear();
  host?.onExtensionBlocksChanged([]);
}

export function listAllExtensionBlocks(): readonly BlockManagerBlockInput[] {
  return [...extensionBlockByExt.values()].flat();
}

export function listExtensionContributedPanels(): readonly EditorPanel[] {
  return [];
}
