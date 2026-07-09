import { describe, expect, it } from "vitest";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { ElementStylePanelController } from "./element-style-panel.controllers";
import type Editor from "../editor/editor.controllers";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";

function createMockEditor(element?: ReturnType<typeof HTMLElementControllers.create>) {
  let selected = element;
  let viewport: CanvasViewportPreset = "full";
  let preset: "base" | "mobile" | "tablet" | "desktop" = "base";

  const listeners = new Map<string, Set<() => void>>();

  const editor = {
    getSelectedElement: () => selected,
    getCanvasViewport: () => viewport,
    setCanvasViewport: (next: CanvasViewportPreset) => {
      viewport = next;
      listeners.get("viewport:changed")?.forEach((fn) => fn());
    },
    setStyleEditPreset: (next: typeof preset) => {
      preset = next;
    },
    updateSelectedElement: (patch: { attributes?: Record<string, unknown> }) => {
      if (!selected || !patch.attributes) return;
      selected = {
        ...selected,
        attributes: { ...selected.attributes, ...patch.attributes },
      } as typeof selected;
    },
    getTheme: () => null,
    getCanvasContainer: () => null,
    on: (event: string, handler: () => void) => {
      const set = listeners.get(event) ?? new Set();
      set.add(handler);
      listeners.set(event, set);
      return () => set.delete(handler);
    },
  } as unknown as Editor;

  return {
    editor,
    getSelected: () => selected,
    setSelected: (next: typeof selected) => {
      selected = next;
    },
    getPreset: () => preset,
  };
}

describe("ElementStylePanelController", () => {
  it("renders three breakpoint tabs aligned with canvas viewport", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    const element = HTMLElementControllers.create("div", {
      attributes: {
        style: "display: flex; gap: 8px",
        "data-wm-element-id": "el-bp",
      } as Record<string, unknown>,
    });

    const { editor } = createMockEditor(element);
    const panel = ElementStylePanelController.mount({ container: host, editor });

    const tabs = host.querySelectorAll(".wm-style-breakpoint-btn");
    expect(tabs.length).toBe(3);
    expect(host.querySelector('[data-preset="mobile"]')).toBeTruthy();
    expect(host.querySelector('[data-preset="tablet"]')).toBeTruthy();
    expect(host.querySelector('[data-preset="base"]')).toBeTruthy();
    expect(host.querySelector('[data-preset="desktop"]')).toBeFalsy();

    panel.destroy();
  });

  it("syncs canvas viewport when a style breakpoint tab is clicked", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    const element = HTMLElementControllers.create("div", {
      attributes: { "data-wm-element-id": "el-sync" } as Record<string, unknown>,
    });

    let viewport: CanvasViewportPreset = "full";
    const listeners = new Map<string, Set<() => void>>();
    const editor = {
      getSelectedElement: () => element,
      getCanvasViewport: () => viewport,
      setCanvasViewport: (next: CanvasViewportPreset) => {
        viewport = next;
        listeners.get("viewport:changed")?.forEach((fn) => fn());
      },
      setStyleEditPreset: () => undefined,
      updateSelectedElement: () => undefined,
      getTheme: () => null,
      getCanvasContainer: () => null,
      on: (event: string, handler: () => void) => {
        const set = listeners.get(event) ?? new Set();
        set.add(handler);
        listeners.set(event, set);
        return () => set.delete(handler);
      },
    } as unknown as Editor;

    const panel = ElementStylePanelController.mount({ container: host, editor });

    const mobileBtn = host.querySelector('[data-preset="mobile"]') as HTMLButtonElement;
    mobileBtn.click();
    expect(viewport).toBe("mobile");
    expect(mobileBtn.classList.contains("is-active")).toBe(true);

    panel.destroy();
  });

  it("follows canvas viewport when top bar changes", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    const element = HTMLElementControllers.create("div", {
      attributes: { "data-wm-element-id": "el-follow" } as Record<string, unknown>,
    });

    const mock = createMockEditor(element);
    const panel = ElementStylePanelController.mount({ container: host, editor: mock.editor });

    mock.editor.setCanvasViewport("tablet");

    const tabletBtn = host.querySelector('[data-preset="tablet"]') as HTMLButtonElement;
    expect(tabletBtn.classList.contains("is-active")).toBe(true);

    panel.destroy();
  });

  it("renders professional sections when an element is selected", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    const element = HTMLElementControllers.create("div", {
      attributes: {
        style: "display: flex; gap: 8px",
        "data-wm-element-id": "el-1",
      } as Record<string, unknown>,
    });

    const { editor } = createMockEditor(element);
    const panel = ElementStylePanelController.mount({ container: host, editor });

    expect(host.querySelector(".wm-sp-panel")).toBeTruthy();
    expect(host.querySelectorAll(".wm-sp-section").length).toBeGreaterThanOrEqual(4);
    expect(host.querySelector(".wm-sp-flex-group")).toBeTruthy();
    expect(host.querySelector(".wm-sp-segment")).toBeTruthy();
    expect(host.querySelector(".wm-sp-field-grid")).toBeTruthy();

    panel.destroy();
  });

  it("shows empty state when nothing is selected", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    const { editor } = createMockEditor(undefined);
    const panel = ElementStylePanelController.mount({ container: host, editor });

    expect(host.querySelector(".wm-style-panel-empty")).toBeTruthy();
    panel.destroy();
  });

  it("applies style patch via layout controls", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    const element = HTMLElementControllers.create("div", {
      attributes: {
        style: "display: block",
        "data-wm-element-id": "el-2",
      } as Record<string, unknown>,
    });

    const mock = createMockEditor(element);
    const panel = ElementStylePanelController.mount({ container: host, editor: mock.editor });

    const displaySelect = host.querySelector(
      ".wm-sp-section .wm-sp-select",
    ) as HTMLSelectElement;
    expect(displaySelect).toBeTruthy();
    displaySelect.value = "flex";
    displaySelect.dispatchEvent(new Event("change", { bubbles: true }));

    const style = String((mock.getSelected()?.attributes as Record<string, unknown>).style);
    expect(style).toContain("display: flex");

    panel.destroy();
  });
});
