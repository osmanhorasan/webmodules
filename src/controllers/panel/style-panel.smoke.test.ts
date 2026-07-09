import { describe, expect, it } from "vitest";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { ElementStylePanelController } from "../panel/element-style-panel.controllers";
import type Editor from "../editor/editor.controllers";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { writeBreakpointOverride } from "../html/responsive-style.helpers";

function createSmokeEditor(element: ReturnType<typeof HTMLElementControllers.create>) {
  let selected = element;
  let viewport: CanvasViewportPreset = "full";

  const listeners = new Map<string, Set<() => void>>();

  const editor = {
    getSelectedElement: () => selected,
    getCanvasViewport: () => viewport,
    setCanvasViewport: (next: CanvasViewportPreset) => {
      viewport = next;
      listeners.get("viewport:changed")?.forEach((fn) => fn());
    },
    setStyleEditPreset: () => undefined,
    updateSelectedElement: (patch: { attributes?: Record<string, unknown> }) => {
      if (!patch.attributes) return;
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

  return { editor, getSelected: () => selected };
}

describe("style panel smoke", () => {
  it("desktop breakpoint tab shows override dot on inactive tab", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    let element = HTMLElementControllers.create("div", {
      attributes: {
        style: "color: black",
        "data-wm-element-id": "smoke-1",
      } as Record<string, unknown>,
    }) as ReturnType<typeof HTMLElementControllers.create>;
    element = writeBreakpointOverride(element, "desktop", "color: red");

    const { editor } = createSmokeEditor(element);
    const panel = ElementStylePanelController.mount({ container: host, editor });

    const desktopBtn = host.querySelector(
      '[data-preset="desktop"]',
    ) as HTMLButtonElement;
    expect(desktopBtn).toBeTruthy();

    const baseBtn = host.querySelector('[data-preset="base"]') as HTMLButtonElement;
    baseBtn.click();

    expect(desktopBtn.querySelector(".wm-style-breakpoint-dot")).toBeTruthy();
    expect(baseBtn.querySelector(".wm-style-breakpoint-dot")).toBeFalsy();

    panel.destroy();
  });

  it("border section renders uniform radius row", () => {
    const doc = document.implementation.createHTMLDocument("");
    const host = doc.createElement("div");
    doc.body.appendChild(host);

    const element = HTMLElementControllers.create("div", {
      attributes: {
        style: "border-radius: 8px",
        "data-wm-element-id": "smoke-2",
      } as Record<string, unknown>,
    });

    const { editor } = createSmokeEditor(element);
    const panel = ElementStylePanelController.mount({ container: host, editor });

    expect(host.querySelector(".wm-sp-uniform-row")).toBeTruthy();

    panel.destroy();
  });
});
