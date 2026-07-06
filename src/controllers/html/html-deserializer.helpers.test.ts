import { describe, expect, it } from "vitest";
import { parseHtmlToComponentTree } from "./html-deserializer.helpers";

describe("parseHtmlToComponentTree", () => {
  it("ignores whitespace-only text between elements", () => {
    const { element } = parseHtmlToComponentTree(
      `<div class="wm-row">
        <div class="wm-col"></div>
        <div class="wm-col"></div>
      </div>`,
    );

    expect(element.tag).toBe("div");
    expect(element.children?.length).toBe(2);
    expect(element.children?.every((child) => child.tag === "div")).toBe(true);
  });

  it("keeps single root grid wrapper for page apply", () => {
    const { element } = parseHtmlToComponentTree(
      `<div class="wm-row"><div class="wm-col"></div></div>`,
    );
    expect(element.attributes?.class).toBe("wm-row");
    expect(element.children?.length).toBe(1);
  });
});
