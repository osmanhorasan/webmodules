import { describe, expect, it } from "vitest";
import {
  getParsedStylesheet,
  parseClassStyleRules,
  readElementClassList,
  resolveClassStyleMap,
  resolveClassStyleMapForElement,
} from "./class-style-resolve.helpers";
import { ElementStyleController } from "./element-style.controllers";

describe("parseClassStyleRules", () => {
  it("tek class kuralını parse eder", () => {
    const rules = parseClassStyleRules(`
      .text-gray-600 { color: #4b5563; }
      .p-6 { padding: 1.5rem; }
    `);
    expect(rules).toHaveLength(2);
    expect(rules[0]!.classes).toEqual(["text-gray-600"]);
    expect(rules[0]!.declarations.color).toBe("#4b5563");
    expect(rules[1]!.declarations["padding-top"]).toBe("1.5rem");
  });

  it("bileşik class seçiciyi parse eder", () => {
    const rules = parseClassStyleRules(`.flex.items-center { display: flex; align-items: center; }`);
    expect(rules[0]!.classes).toEqual(["flex", "items-center"]);
  });
  it("parse cache — aynı CSS ikinci kez parse edilmez (byClass dolu)", () => {
    const css = `.a { color: red; }\n.b { color: blue; }`;
    const first = getParsedStylesheet(css);
    const second = getParsedStylesheet(css);
    expect(second).toBe(first);
    expect(first.byClass.get("a")?.[0]?.declarations.color).toBe("red");
  });
});

describe("resolveClassStyleMap", () => {
  const css = `
    .body-font { font-family: system-ui, sans-serif; }
    .text-gray-600 { color: #4b5563; }
    .flex { display: flex; }
    .p-4 { padding: 1rem; }
    .w-full { width: 100%; }
  `;

  it("element class'larına göre özellikleri birleştirir", () => {
    const map = resolveClassStyleMap(
      ["flex", "p-4", "text-gray-600", "body-font", "w-full"],
      css,
    );
    expect(map.display).toBe("flex");
    expect(map["padding-top"]).toBe("1rem");
    expect(map.color).toBe("#4b5563");
    expect(map["font-family"]).toBe("system-ui, sans-serif");
    expect(map.width).toBe("100%");
  });

  it("eşleşmeyen class'ları yok sayar", () => {
    expect(resolveClassStyleMap(["nope"], css)).toEqual({});
  });
});

describe("ElementStyleController.getStyleValues + class CSS", () => {
  it("inline boşken class CSS ile stil alanlarını doldurur", () => {
    const css = `
      .text-gray-600 { color: #4b5563; }
      .p-6 { padding: 1.5rem; }
      .max-w-sm { max-width: 24rem; }
    `;
    const element = {
      tag: "div",
      attributes: {
        class: "p-6 text-gray-600 max-w-sm",
      } as Record<string, unknown>,
    };

    const values = ElementStyleController.getStyleValues(element, "base", {
      stylesheetCss: css,
    });

    expect(values["style.paddingTop"]).toBe("1.5rem");
    expect(values["style.color"]).toBe("#4b5563");
    expect(values["style.maxWidth"]).toBe("24rem");
  });

  it("inline stil class değerini ezer", () => {
    const element = {
      tag: "div",
      attributes: {
        class: "text-gray-600",
        style: "color: red",
      } as Record<string, unknown>,
    };
    const values = ElementStyleController.getStyleValues(element, "base", {
      stylesheetCss: `.text-gray-600 { color: #4b5563; }`,
    });
    expect(values["style.color"]).toBe("red");
  });

  it("readElementClassList class token üretir", () => {
    expect(
      readElementClassList({
        tag: "p",
        attributes: { class: " a  b " } as Record<string, unknown>,
      }),
    ).toEqual(["a", "b"]);
  });

  it("resolveClassStyleMapForElement çalışır", () => {
    const map = resolveClassStyleMapForElement(
      {
        tag: "div",
        attributes: { class: "flex" } as Record<string, unknown>,
      },
      `.flex { display: flex; }`,
    );
    expect(map.display).toBe("flex");
  });
});
