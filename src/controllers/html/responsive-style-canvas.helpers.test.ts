import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { applyEffectiveStylesToContainer } from "./responsive-style-canvas.helpers";
import {
  resolveEffectiveStyle,
  writeBreakpointOverride,
} from "./responsive-style.helpers";

describe("applyEffectiveStylesToContainer", () => {
  it("applies tablet/mobile overrides onto matching canvas DOM nodes", () => {
    expect(BLOCK_ELEMENT_ATTR).toBe("data-wm-element-id");

    let model: HTMLElementTypes = {
      tag: "div",
      attributes: {
        [BLOCK_ELEMENT_ATTR]: "el-1",
        style: "display:grid;width:auto",
      } as Record<string, unknown>,
    };
    model = writeBreakpointOverride(model, "tablet", "width:100px");
    model = writeBreakpointOverride(model, "mobile", "display:block;width:100px");

    expect(
      String((model.attributes as Record<string, unknown>)[BLOCK_ELEMENT_ATTR]),
    ).toBe("el-1");
    expect(resolveEffectiveStyle(model, "tablet")).toMatch(/width:\s*100px/);

    const dom = new JSDOM(`<!DOCTYPE html><html><body><div id="host"></div></body></html>`);
    const host = dom.window.document.getElementById("host")!;
    const el = dom.window.document.createElement("div");
    el.setAttribute(BLOCK_ELEMENT_ATTR, "el-1");
    el.setAttribute("style", "display:grid;width:auto");
    host.appendChild(el);

    expect(host.querySelectorAll(`[${BLOCK_ELEMENT_ATTR}]`).length).toBe(1);

    applyEffectiveStylesToContainer(host, [model], "tablet");
    expect(el.getAttribute("style") ?? "").toMatch(/width:\s*100px/);

    applyEffectiveStylesToContainer(host, [model], "mobile");
    expect(el.getAttribute("style") ?? "").toMatch(/display:\s*block/);

    applyEffectiveStylesToContainer(host, [model], "full");
    expect(el.getAttribute("style") ?? "").toMatch(/width:\s*auto/);
  });
});
