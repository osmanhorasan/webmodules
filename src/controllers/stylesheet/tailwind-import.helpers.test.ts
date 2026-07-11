import { describe, expect, it } from "vitest";
import { StylesheetRuntimeController } from "./stylesheet-runtime.controllers";
import {
  encodeCssAsDataUrl,
  elementTreeHasClassAttributes,
  evaluateCssImport,
  htmlSourceHasClassAttributes,
  looksLikeTailwindPreflight,
  mergeComponentImportStyles,
} from "./tailwind-import.helpers";

describe("mergeComponentImportStyles", () => {
  it("extracted + pasted CSS birleştirir", () => {
    expect(mergeComponentImportStyles(".a{}", "  .b{}  ")).toBe(".a{}\n\n.b{}");
  });

  it("boş parçaları atlar", () => {
    expect(mergeComponentImportStyles("", ".only{}")).toBe(".only{}");
    expect(mergeComponentImportStyles("  ", "  ")).toBe("");
  });
});

describe("looksLikeTailwindPreflight", () => {
  it("klasik Preflight kalıbını yakalar", () => {
    const css = `*, ::before, ::after {
  box-sizing: border-box;
  border: 0 solid transparent;
}`;
    expect(looksLikeTailwindPreflight(css)).toBe(true);
  });

  it("utilities-only CSS için false döner", () => {
    expect(looksLikeTailwindPreflight(".p-6 { padding: 1.5rem; }")).toBe(false);
  });
});

describe("evaluateCssImport", () => {
  it("@tailwind direktifinde engeller", () => {
    const result = evaluateCssImport({
      extractedStyles: "",
      pastedCss: "@tailwind utilities;",
      htmlHasClasses: true,
    });
    expect(result.blocked).toBe(true);
    expect(StylesheetRuntimeController.containsTailwindDirectives(result.mergedCss)).toBe(
      true,
    );
  });

  it("class var CSS yoksa missingCssWarning", () => {
    const result = evaluateCssImport({
      extractedStyles: "",
      pastedCss: "",
      htmlHasClasses: true,
    });
    expect(result.blocked).toBe(false);
    expect(result.missingCssWarning).toBe(true);
  });

  it("geçerli utilities CSS ile uyarı vermez", () => {
    const result = evaluateCssImport({
      extractedStyles: ".x{}",
      pastedCss: ".y{}",
      htmlHasClasses: true,
    });
    expect(result.blocked).toBe(false);
    expect(result.missingCssWarning).toBe(false);
    expect(result.mergedCss).toContain(".x{}");
    expect(result.mergedCss).toContain(".y{}");
  });
});

describe("html class detection", () => {
  it("htmlSourceHasClassAttributes", () => {
    expect(htmlSourceHasClassAttributes('<div class="p-4">')).toBe(true);
    expect(htmlSourceHasClassAttributes("<div>")).toBe(false);
  });

  it("elementTreeHasClassAttributes", () => {
    expect(
      elementTreeHasClassAttributes({
        tag: "div",
        attributes: { class: "flex" } as Record<string, unknown>,
      }),
    ).toBe(true);
    expect(
      elementTreeHasClassAttributes({
        tag: "div",
        children: [
          {
            tag: "span",
            attributes: { class: "text-sm" } as Record<string, unknown>,
          },
        ],
      }),
    ).toBe(true);
  });
});

describe("encodeCssAsDataUrl + collectRuntimeCss", () => {
  it("data URL decode edilip component styles runtime'a girer", () => {
    const css = ".rounded-xl { border-radius: 0.75rem; }";
    const dataUrl = encodeCssAsDataUrl(css);
    expect(StylesheetRuntimeController.decodeStyleAssetContent(dataUrl)).toBe(css);

    const runtime = StylesheetRuntimeController.collectRuntimeCss(
      {
        metadata: { name: "t", version: "1" },
        pages: [
          {
            id: "p1" as never,
            name: "home",
            title: "Home",
            route: "/" as never,
            content: [
              {
                tag: "div",
                attributes: {
                  "data-wm-component-id": "c1",
                } as Record<string, unknown>,
              },
            ],
          },
        ],
        components: [
          {
            id: "c1" as never,
            name: "Card",
            category: "content",
            element: { tag: "div" },
            metadata: {
              id: "c1" as never,
              type: "component",
              category: "content",
              label: "Card",
            },
            styles: css,
          },
        ],
      },
      { pageId: "p1" as never },
    );

    expect(runtime).toContain(css);
    expect(runtime).toContain("component: Card");
  });
});
