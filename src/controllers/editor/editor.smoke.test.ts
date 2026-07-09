import { describe, expect, it, afterEach, beforeAll } from "vitest";
import Editor from "./editor.controllers";
import type { ID, Path } from "../../modules/common/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { writeStyleFieldBind } from "../ui/style-controls/style-bind.helpers";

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

  it("persists style field binds on selected element export", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    const bound = writeStyleFieldBind(
      HTMLElementControllers.create("div", {
        attributes: { style: "color: red" } as Record<string, unknown>,
      }),
      "background-color",
      "theme.primary",
    );

    const editor = new Editor({
      container: host,
      project: {
        metadata: { name: "Bind", version: "1.0.0" },
        pages: [
          {
            id: "p1" as ID,
            name: "home",
            title: "Home",
            route: "/" as Path,
            content: [bound],
          },
        ],
      },
    });

    const exported = editor.exportProject();
    const attrs = exported.pages?.[0]?.content?.[0]?.attributes as Record<string, unknown>;
    expect(attrs["data-wm-style-binds"]).toContain("theme.primary");
    editor.destroy();
    host.remove();
  });
});
