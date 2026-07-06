import { describe, expect, it } from "vitest";
import type { HTMLElementTypes } from "../../modules/html/index";
import { resolvePageElementsFromHtml } from "./code-editor.helpers";

describe("resolvePageElementsFromHtml", () => {
  it("keeps single root element with children", () => {
    const root: HTMLElementTypes = {
      tag: "div",
      attributes: { class: "wm-row" },
      children: [{ tag: "div", attributes: { class: "wm-col" } }],
    };
    expect(resolvePageElementsFromHtml(root)).toEqual([root]);
  });

  it("unwraps synthetic import root only", () => {
    const root: HTMLElementTypes = {
      tag: "div",
      attributes: { class: "wm-import-root" },
      children: [
        { tag: "div", attributes: { class: "wm-row" } },
        { tag: "p", content: "x" },
      ],
    };
    expect(resolvePageElementsFromHtml(root)).toHaveLength(2);
  });
});
