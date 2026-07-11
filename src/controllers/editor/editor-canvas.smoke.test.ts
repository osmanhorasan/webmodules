import { describe, expect, it, afterEach, beforeAll } from "vitest";
import Editor from "../editor/editor.controllers";
import type { ID, Path } from "../../modules/common/index";
import { HTMLElementControllers } from "../html/html_element.controllers";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
});

function minimalProject(content: import("../../modules/html/index").HTMLElementTypes[]) {
  return {
    metadata: { name: "Canvas", version: "1.0.0" },
    pages: [
      {
        id: "page-home" as ID,
        name: "home",
        title: "Ana",
        route: "/" as Path,
        content,
      },
    ],
  };
}

describe("Editor canvas selection smoke", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("selectElement updates editor state and getSelectedElement", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const target = HTMLElementControllers.create("div", {
      attributes: {
        "data-wm-element-id": "sel-target",
        style: "width:100px;height:40px",
      } as Record<string, unknown>,
      content: "Select me",
    });

    const editor = new Editor({
      container: host,
      project: minimalProject([target]),
    });

    editor.selectElement("sel-target");

    expect(editor.getState().selectedElement).toBe("sel-target");
    expect(editor.getSelectedElement()?.attributes?.["data-wm-element-id"]).toBe("sel-target");
    expect(host.querySelector(".wm-element-properties-root")).toBeTruthy();

    editor.selectElement(null);
    expect(editor.getState().selectedElement).toBeUndefined();
    expect(editor.getSelectedElement()).toBeNull();

    editor.destroy();
  });

  it("canvas renders selected element in viewport", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const target = HTMLElementControllers.create("h1", {
      attributes: { "data-wm-element-id": "style-target" } as Record<string, unknown>,
      content: "Heading",
    });

    const editor = new Editor({
      container: host,
      project: minimalProject([target]),
    });

    editor.selectElement("style-target");

    const canvasNode = host.querySelector('[data-wm-element-id="style-target"]');
    expect(canvasNode).toBeTruthy();
    expect(host.querySelector(".wm-canvas-viewport-inner")).toBeTruthy();

    editor.destroy();
  });

  it("enterComponentEditMode and exit round-trip", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const componentId = "comp-1" as ID;
    const editor = new Editor({
      container: host,
      project: {
        metadata: { name: "Comp", version: "1.0.0" },
        pages: [
          {
            id: "p1" as ID,
            name: "home",
            title: "Home",
            route: "/" as Path,
            content: [
              {
                tag: "div",
                attributes: { "data-wm-element-id": "root-el" } as Record<string, unknown>,
                content: "Root",
              },
            ],
          },
        ],
        components: [
          {
            id: componentId,
            name: "Card",
            category: "custom",
            element: {
              tag: "div",
              attributes: { "data-wm-element-id": "comp-inner" } as Record<string, unknown>,
              content: "Inner",
            },
            metadata: { id: componentId, type: "component", label: "Card" },
          },
        ],
      },
    });

    editor.enterComponentEditMode(componentId);
    expect(editor.getState().componentEditMode).toBe(componentId);

    editor.exitComponentEditMode();
    expect(editor.getState().componentEditMode).toBeUndefined();

    editor.destroy();
  });
});
