/**
 * @fileoverview Canvas selection + element-box resize math smoke tests
 */
import { describe, expect, it, afterEach, beforeAll } from "vitest";
import {
  CANVAS_ELEMENT_SELECTED_CLASS,
  CanvasSelectionController,
} from "./canvas-selection.controllers";
import { CanvasResizeController, CANVAS_RESIZE_HANDLE_CLASS } from "./canvas-resize.controllers";
import {
  computeResizedBox,
  resolveStartAspectRatio,
  buildSizeStylePatch,
  type ResizeSession,
} from "./element-box.helpers";
import { HTMLElementControllers } from "../html/html_element.controllers";
import type Editor from "../editor/editor.controllers";
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
});

function mockEditor(selected?: string) {
  let selectedElement = selected;
  return {
    getState: () => ({ selectedElement }),
    selectElement: (id: string | null) => {
      selectedElement = id ?? undefined;
    },
    deleteElement: () => {
      selectedElement = undefined;
    },
    getSelectedElement: () => null,
    updateSelectedElement: () => undefined,
    getStyleEditPreset: () => "base" as const,
    on: () => () => undefined,
    off: () => undefined,
  } as unknown as Editor;
}

describe("element-box helpers", () => {
  it("computeResizedBox grows east edge", () => {
    const start = new DOMRect(10, 20, 100, 50);
    const session: ResizeSession = {
      handle: "e",
      elementId: "el-1",
      startClientRect: start,
      startBox: { width: 100, height: 50, marginLeft: 0, marginTop: 0 },
      aspectRatio: 2,
    };
    const next = computeResizedBox(session, 10 + 160, 20 + 25);
    expect(next.width).toBeGreaterThanOrEqual(150);
    expect(next.height).toBe(50);
  });

  it("resolveStartAspectRatio and buildSizeStylePatch", () => {
    expect(resolveStartAspectRatio(new DOMRect(0, 0, 200, 100))).toBe(2);
    const el = HTMLElementControllers.create("div", {
      attributes: { style: "width:40px;height:20px" } as Record<string, unknown>,
    });
    const patch = buildSizeStylePatch(
      el,
      { width: 120, height: 80, marginLeft: 4, marginTop: 2 },
      "base",
    );
    const style = String((patch.attributes as Record<string, unknown>).style ?? "");
    expect(style).toContain("120px");
    expect(style).toContain("80px");
  });
});

describe("CanvasSelectionController", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("highlights element on canvas click via data attribute", () => {
    const canvas = document.createElement("div");
    document.body.appendChild(canvas);
    const child = document.createElement("div");
    child.setAttribute(BLOCK_ELEMENT_ATTR, "sel-1");
    child.textContent = "Hi";
    canvas.appendChild(child);

    const editor = mockEditor();
    const mount = CanvasSelectionController.mount({ canvas, editor });

    child.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(editor.getState().selectedElement).toBe("sel-1");
    expect(child.classList.contains(CANVAS_ELEMENT_SELECTED_CLASS)).toBe(true);

    mount.refreshHighlight();
    expect(child.classList.contains(CANVAS_ELEMENT_SELECTED_CLASS)).toBe(true);

    mount.cleanup();
  });
});

describe("CanvasResizeController", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("mounts eight resize handles when resize mode is entered", () => {
    const canvas = document.createElement("div");
    canvas.style.position = "relative";
    document.body.appendChild(canvas);

    const child = document.createElement("div");
    child.setAttribute(BLOCK_ELEMENT_ATTR, "resize-target");
    Object.defineProperty(child, "getBoundingClientRect", {
      value: () => new DOMRect(0, 0, 120, 60),
    });
    canvas.appendChild(child);

    const editor = mockEditor("resize-target");
    const mount = CanvasResizeController.mount({ canvas, editor });

    mount.enterResizeMode();
    expect(mount.isResizeModeActive()).toBe(true);
    const handles = canvas.querySelectorAll(`.${CANVAS_RESIZE_HANDLE_CLASS}`);
    expect(handles.length).toBe(8);

    mount.exitResizeMode();
    expect(mount.isResizeModeActive()).toBe(false);
    mount.cleanup();
  });
});
