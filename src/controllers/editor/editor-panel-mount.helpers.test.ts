import { describe, expect, it } from "vitest";
import type { ID } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { Component } from "../../modules/component/index";
import type { ResolvedPanelMount } from "../../modules/editor/editor.types";
import { DEFAULT_EDITOR_PANEL_LAYOUT } from "../../modules/panel/index";
import { EDITOR_PANEL_BODY_CLASS } from "../panel/panel.shell";
import {
  applyTopBarShortcut,
  collectPaletteComponents,
  createPagesPanelShell,
  isEditorShortcutBlockedState,
  mountZoneRailIfNeeded,
  resolveCanvasPanelHost,
  resolveConfiguredPanelContainer,
  resolveTopBarShortcut,
  tryMountConfiguredPanel,
} from "./editor-panel-mount.helpers";
import { createCanvasDropZone } from "./editor-canvas-mount.helpers";
import { createExtensionsPanelEditorHost } from "./editor-list-panel-mount.helpers";

function keyEvent(
  key: string,
  mods: { ctrl?: boolean; meta?: boolean; shift?: boolean } = {},
) {
  return {
    key,
    ctrlKey: Boolean(mods.ctrl),
    metaKey: Boolean(mods.meta),
    shiftKey: Boolean(mods.shift),
  };
}

describe("panel container resolve", () => {
  it("returns undefined when config is missing", () => {
    expect(
      resolveConfiguredPanelContainer(undefined, "assets", () => {
        throw new Error("should not resolve");
      }),
    ).toBeUndefined();
  });

  it("fills fallback panelId and mounts when container exists", () => {
    const el = document.createElement("div");
    const seen: string[] = [];
    const result = tryMountConfiguredPanel(
      { enabled: true } as ResolvedPanelMount,
      "assets",
      (config, fallback) => {
        seen.push(String(config.panelId), fallback);
        return el;
      },
      (container) => container.id || "ok",
    );
    expect(result).toBe("ok");
    expect(seen).toEqual(["assets", "assets"]);
  });

  it("calls onMissing when container is absent", () => {
    const missing: string[] = [];
    const result = tryMountConfiguredPanel(
      { enabled: true, panelId: "custom" as ID } as ResolvedPanelMount,
      "assets",
      () => undefined,
      () => "mounted",
      (panelId) => missing.push(panelId),
    );
    expect(result).toBeUndefined();
    expect(missing).toEqual(["custom"]);
  });
});

describe("canvas panel host + drop zone", () => {
  it("resolves the canvas HTMLElement host", () => {
    const host = document.createElement("div");
    const layout = {
      ...DEFAULT_EDITOR_PANEL_LAYOUT,
      panels: DEFAULT_EDITOR_PANEL_LAYOUT.panels.map((panel) =>
        panel.type === "canvas" ? { ...panel, container: host } : panel,
      ),
    };
    expect(resolveCanvasPanelHost(layout)).toBe(host);
  });

  it("throws when canvas container is missing", () => {
    expect(() => resolveCanvasPanelHost(DEFAULT_EDITOR_PANEL_LAYOUT)).toThrow(
      /Canvas panel container/,
    );
  });

  it("builds the canvas drop zone", () => {
    const zone = createCanvasDropZone();
    expect(zone.id).toBe("canvas-root");
    expect(zone.allowNested).toBe(true);
    expect(zone.allowMultiple).toBe(true);
  });
});

describe("top bar shortcuts", () => {
  it("maps save / export / undo / redo", () => {
    expect(resolveTopBarShortcut(keyEvent("s", { ctrl: true }))).toBe("save");
    expect(resolveTopBarShortcut(keyEvent("S", { meta: true, shift: true }))).toBe(
      "export-file",
    );
    expect(resolveTopBarShortcut(keyEvent("z", { ctrl: true }))).toBe("undo");
    expect(resolveTopBarShortcut(keyEvent("z", { ctrl: true, shift: true }))).toBe(
      "redo",
    );
    expect(resolveTopBarShortcut(keyEvent("y", { ctrl: true }))).toBe("redo");
    expect(resolveTopBarShortcut(keyEvent("s"))).toBeUndefined();
  });

  it("dispatches shortcut actions", () => {
    const calls: string[] = [];
    const actions = {
      save: () => calls.push("save"),
      exportFile: () => calls.push("export"),
      undo: () => calls.push("undo"),
      redo: () => calls.push("redo"),
    };
    applyTopBarShortcut("save", actions);
    applyTopBarShortcut("export-file", actions);
    applyTopBarShortcut("undo", actions);
    applyTopBarShortcut("redo", actions);
    expect(calls).toEqual(["save", "export", "undo", "redo"]);
  });

  it("blocks shortcuts when overlays are open", () => {
    expect(
      isEditorShortcutBlockedState({
        settingsOpen: false,
        previewOpen: false,
        assetPickerOpen: false,
        hasModalOverlay: false,
      }),
    ).toBe(false);
    expect(
      isEditorShortcutBlockedState({
        settingsOpen: true,
        previewOpen: false,
        assetPickerOpen: false,
        hasModalOverlay: false,
      }),
    ).toBe(true);
  });
});

describe("palette components", () => {
  it("merges config components with project components", () => {
    const project: ProjectSchema = {
      metadata: { name: "P", version: "1.0.0" },
      components: [
        { id: "proj" as ID, name: "Proj", root: { tag: "div" } } as Component,
      ],
    };
    const merged = collectPaletteComponents(project, {
      enabled: true,
      panelId: "palette" as ID,
      includeBuiltins: true,
      includeProjectComponents: true,
      components: [
        { id: "ext" as ID, name: "Ext", root: { tag: "span" } } as Component,
      ],
    });
    expect(merged.map((item) => item.id).sort()).toEqual(["ext", "proj"]);
  });
});

describe("pages panel shell", () => {
  it("creates pages and layers bodies", () => {
    const container = document.createElement("div");
    const body = document.createElement("div");
    body.className = EDITOR_PANEL_BODY_CLASS;
    container.appendChild(body);
    const shell = createPagesPanelShell(container);
    expect(shell.pagesBody.className).toContain("wm-pages-panel-section-body");
    expect(shell.layersBody.className).toContain("wm-pages-panel-section-body");
    expect(body.querySelector(".wm-pages-panel-section-title")?.textContent).toBe(
      "Katmanlar",
    );
  });
});

describe("zone rail", () => {
  it("skips when a zone has a single panel", () => {
    const root = document.createElement("div");
    const right = document.createElement("div");
    right.setAttribute("data-wm-zone", "right");
    root.appendChild(right);
    expect(
      mountZoneRailIfNeeded(root, DEFAULT_EDITOR_PANEL_LAYOUT, "right"),
    ).toBeUndefined();
  });

  it("mounts when a zone has multiple panels", () => {
    const root = document.createElement("div");
    const left = document.createElement("div");
    left.setAttribute("data-wm-zone", "left");
    for (const id of ["palette", "layers", "theme"]) {
      const panel = document.createElement("div");
      panel.setAttribute("data-wm-panel", id);
      left.appendChild(panel);
    }
    root.appendChild(left);
    const mount = mountZoneRailIfNeeded(root, DEFAULT_EDITOR_PANEL_LAYOUT, "left");
    expect(mount).toBeTruthy();
    mount?.destroy();
  });
});

describe("extensions panel host", () => {
  it("omits publish when registry is off", () => {
    const host = createExtensionsPanelEditorHost(
      {
        listExtensions: () => [],
        installExtension: () => ({ ok: true, errors: [] }),
        uninstallExtension: () => ({ ok: true, errors: [] }),
        setExtensionEnabled: () => ({ ok: true, errors: [] }),
        exportUiKit: () => ({}),
        getProject: () => ({ metadata: { name: "P", version: "1" } }),
        publishExtension: async () => undefined,
      } as never,
      false,
    );
    expect(host.publishExtension).toBeUndefined();
    expect(host.listExtensions()).toEqual([]);
  });
});
