import { describe, expect, it, afterEach, beforeAll } from "vitest";
import Editor from "./editor.controllers";
import type { ID, Path } from "../../modules/common/index";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
});

describe("Editor smoke", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("boots into a container and exports project", () => {
    const host = document.createElement("div");
    host.id = "wm-smoke";
    document.body.appendChild(host);

    const editor = new Editor({
      container: host,
      project: {
        metadata: { name: "Smoke", version: "1.0.0" },
        pages: [
          {
            id: "page-home" as ID,
            name: "home",
            title: "Ana",
            route: "/" as Path,
            content: [{ tag: "h1", content: "Smoke Test" }],
          },
        ],
      },
    });

    const exported = editor.exportProject();
    expect(exported.metadata.name).toBe("Smoke");
    expect(exported.pages?.[0]?.title).toBe("Ana");
    expect(host.childElementCount).toBeGreaterThan(0);
    editor.destroy();
  });
});
