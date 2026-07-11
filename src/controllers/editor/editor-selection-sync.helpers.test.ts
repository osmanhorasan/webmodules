import { describe, expect, it, vi } from "vitest";
import {
  resolveElementDomId,
  resolveSelectionAfterRender,
  isCanvasInteractionBlocked,
} from "./editor-selection-sync.helpers";
import { createEditorEventBus } from "./editor-events.helpers";
import {
  appendPageToProject,
  removePageFromProject,
  createPageId,
} from "./editor-project-ops.helpers";
import type { ID, Path } from "../../modules/common/index";
import { HTMLElementControllers } from "../html/html_element.controllers";

describe("editor-selection-sync", () => {
  it("resolveElementDomId reads data-wm-element-id", () => {
    const el = HTMLElementControllers.create("div", {
      attributes: { "data-wm-element-id": "x1" } as Record<string, unknown>,
    });
    expect(resolveElementDomId(el)).toBe("x1");
    expect(resolveElementDomId(undefined)).toBeUndefined();
  });

  it("resolveSelectionAfterRender clears missing selection", () => {
    const result = resolveSelectionAfterRender(
      { metadata: { name: "p", version: "1" }, pages: [] },
      {
        id: "p1" as ID,
        name: "home",
        title: "Home",
        route: "/" as Path,
        content: [],
      },
      "gone",
      () => null,
    );
    expect(result.clear).toBe(true);
  });

  it("isCanvasInteractionBlocked", () => {
    expect(
      isCanvasInteractionBlocked({
        dragDropDragging: false,
        resizing: true,
        reordering: false,
      }),
    ).toBe(true);
  });
});

describe("editor-events", () => {
  it("on/emit/off", () => {
    const bus = createEditorEventBus();
    const handler = vi.fn();
    const off = bus.on("test", handler);
    bus.emit("test", { ok: true });
    expect(handler).toHaveBeenCalledWith({ ok: true });
    off();
    bus.emit("test", { ok: false });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});

describe("editor-project-ops", () => {
  it("append and remove page", () => {
    const page = {
      id: createPageId(),
      name: "about",
      title: "About",
      route: "/about" as Path,
      content: [],
    };
    const withPage = appendPageToProject(
      { metadata: { name: "Demo", version: "1" }, pages: [] },
      page,
    );
    expect(withPage.pages).toHaveLength(1);
    const removed = removePageFromProject(withPage, page.id);
    expect(removed.pages).toHaveLength(0);
  });
});
