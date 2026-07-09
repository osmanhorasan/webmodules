import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { stripEditorChromeFromDom } from "./element-clone.helpers";

describe("stripEditorChromeFromDom", () => {
  it("removes hidden list templates so placeholder content does not remain", () => {
    const dom = new JSDOM(`<div id="host">
      <div class="wm-row" data-wm-list-clone="true"><p>Ürün A</p></div>
      <div class="wm-row" hidden><p>Paragraf metni</p><img src="https://placehold.co/400x200"></div>
    </div>`);
    const host = dom.window.document.getElementById("host")!;

    stripEditorChromeFromDom(host);

    expect(host.querySelectorAll(".wm-row").length).toBe(1);
    expect(host.innerHTML).toContain("Ürün A");
    expect(host.innerHTML).not.toContain("Paragraf metni");
    expect(host.innerHTML).not.toContain("placehold.co");
  });
});
