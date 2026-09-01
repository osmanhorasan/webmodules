import { describe, expect, it } from "vitest";
import type { ID, Path } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import {
  applyAddPage,
  applyPatchPageRoute,
  applyRemovePage,
  createPageId,
} from "./editor-project-ops.helpers";
import { removeCollectionItem, updateCollectionItem } from "./editor-collection.helpers";
import { resolveCanvasAfterProjectImport } from "./editor-canvas-ops.helpers";
import { destroyMount, unmountEditorChrome } from "./editor-chrome.helpers";
import { insertElementInside } from "./element-tree";

function project(): ProjectSchema {
  return {
    metadata: { name: "P", version: "1.0.0" },
    pages: [
      {
        id: "home" as ID,
        name: "home",
        title: "Ana",
        route: "/" as Path,
        content: [{ tag: "p", content: "Hi" }],
      },
    ],
  };
}

describe("editor-project-ops apply*", () => {
  it("adds and removes pages", () => {
    const added = applyAddPage(project(), {
      id: "about" as ID,
      name: "about",
      title: "Hakkında",
      route: "/about" as Path,
      content: [{ tag: "p", content: "A" }],
    });
    expect(added.pages).toHaveLength(2);
    const removed = applyRemovePage(added, "about" as ID);
    expect(removed.pages).toHaveLength(1);
  });

  it("patches route only when it changes", () => {
    const now = "2026-09-01T00:00:00.000Z" as import("../../modules/common/index").Timestamp;
    expect(applyPatchPageRoute(project(), "home" as ID, "/" as Path, now)).toBeNull();
    const next = applyPatchPageRoute(project(), "home" as ID, "/x" as Path, now);
    expect(next?.pages?.[0]?.route).toBe("/x");
  });

  it("createPageId is unique-ish", () => {
    expect(createPageId()).not.toBe(createPageId("other"));
  });
});

describe("editor-collection", () => {
  it("updates and removes by id", () => {
    const items = [{ id: "a" as ID, n: 1 }, { id: "b" as ID, n: 2 }];
    const updated = updateCollectionItem(items, "a" as ID, (item) => ({ ...item, n: 9 }), "missing");
    expect(updated.updated.n).toBe(9);
    const removed = removeCollectionItem(updated.items, "b" as ID, "missing");
    expect(removed.items).toHaveLength(1);
  });
});

describe("editor-canvas-ops import", () => {
  it("renders first page when current is gone", () => {
    const result = resolveCanvasAfterProjectImport(
      [{ id: "p1" as ID }, { id: "p2" as ID }],
      "gone" as ID,
    );
    expect(result.renderFirstPageId).toBe("p1");
    expect(result.refreshCurrent).toBe(false);
  });
});

describe("editor-chrome", () => {
  it("destroyMount calls destroy or cleanup", () => {
    let n = 0;
    destroyMount({ destroy: () => { n += 1; } });
    destroyMount({ cleanup: () => { n += 1; } });
    unmountEditorChrome({ pageListMount: { destroy: () => { n += 1; } } });
    expect(n).toBe(3);
  });
});

describe("insertElementInside", () => {
  it("appends a child when the target exists", () => {
    const tree = [
      {
        tag: "div" as const,
        attributes: { "data-wm-element-id": "root" } as Record<string, unknown>,
        children: [],
      },
    ];
    const next = insertElementInside(tree, "root" as ID, { tag: "span", content: "x" });
    expect(next?.[0]?.children).toHaveLength(1);
  });
});
