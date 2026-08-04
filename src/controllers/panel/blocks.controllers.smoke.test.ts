/**
 * @fileoverview Blocks panel smoke — kaynak grupları
 */
import { describe, expect, it } from "vitest";
import { BlocksController } from "./blocks.controllers";
import type { BlockLibrary } from "../../modules/block/index";

describe("BlocksController source grouping", () => {
  it("groups builtin and extension blocks under separate source headers", () => {
    const library: BlockLibrary = {
      form: [
        {
          id: "block-button",
          sourceType: "html",
          label: "Button",
          category: "form",
          htmlTemplate: { tag: "button", content: "Go" },
        },
        {
          id: "block-kit-btn",
          sourceType: "component",
          label: "ButtonSuccess",
          category: "form",
          componentId: "ext-btn",
          extensionId: "demo.kit",
        },
      ],
    };

    const host = document.createElement("div");
    document.body.appendChild(host);

    const mount = BlocksController.mount({
      container: host,
      library,
      onInsert: () => undefined,
      onDragStart: () => undefined,
      listExtensions: () => [{ id: "demo.kit", name: "Demo Kit" }],
    });

    const sources = [...host.querySelectorAll(".wm-blocks-source")];
    expect(sources.length).toBeGreaterThanOrEqual(2);
    const titles = sources.map(
      (el) => el.querySelector(".wm-blocks-source-title")?.textContent ?? "",
    );
    expect(titles.some((t) => t.includes("Demo Kit"))).toBe(true);
    expect(titles.some((t) => /Varsayılan|Built-in/i.test(t))).toBe(true);
    expect(host.textContent).toContain("ButtonSuccess");

    mount.destroy();
    host.remove();
  });
});
