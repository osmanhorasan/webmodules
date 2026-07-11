import { describe, expect, it } from "vitest";
import type { ID } from "../../modules/common/index";
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import {
  ensurePageContentEditorIds,
  normalizeProjectPageEditorIds,
} from "./editor-element-id.helpers";

describe("ensurePageContentEditorIds", () => {
  it("eksik data-wm-element-id olan API ağacına kimlik atar", () => {
    const { content, changed } = ensurePageContentEditorIds(
      [
        {
          tag: "div",
          attributes: {
            "data-wm-api-endpoint": "demo-products",
            class: "wm-editor-block",
          } as Record<string, unknown>,
          children: [
            {
              tag: "div",
              attributes: { class: "wm-row" } as Record<string, unknown>,
              children: [
                {
                  tag: "h3",
                  attributes: {
                    "data-wm-bind-mode": "api",
                    "data-wm-bind-field": "title",
                  } as Record<string, unknown>,
                },
              ],
            },
          ],
        },
      ],
      "page-home" as ID,
    );

    expect(changed).toBe(true);
    const root = content[0]!;
    expect(
      (root.attributes as Record<string, unknown>)[BLOCK_ELEMENT_ATTR],
    ).toBe("pg-page-home-0");
    const row = root.children?.[0];
    expect(
      (row?.attributes as Record<string, unknown> | undefined)?.[
        BLOCK_ELEMENT_ATTR
      ],
    ).toBe("pg-page-home-0-0");
    const title = row?.children?.[0];
    expect(
      (title?.attributes as Record<string, unknown> | undefined)?.[
        BLOCK_ELEMENT_ATTR
      ],
    ).toBe("pg-page-home-0-0-0");
  });

  it("mevcut kimlikleri bozmaz; sadece eksik çocukları tamamlar", () => {
    const { content, changed } = ensurePageContentEditorIds(
      [
        {
          tag: "section",
          attributes: {
            [BLOCK_ELEMENT_ATTR]: "demo-hero",
          } as Record<string, unknown>,
          children: [
            {
              tag: "p",
              content: "intro",
              attributes: {} as Record<string, unknown>,
            },
          ],
        },
      ],
      "page-home" as ID,
    );

    expect(changed).toBe(true);
    expect(
      (content[0]!.attributes as Record<string, unknown>)[BLOCK_ELEMENT_ATTR],
    ).toBe("demo-hero");
    expect(
      (content[0]!.children?.[0]?.attributes as Record<string, unknown>)[
        BLOCK_ELEMENT_ATTR
      ],
    ).toBe("demo-hero-0");
  });
});

describe("normalizeProjectPageEditorIds", () => {
  it("boş sayfa listesinde değişmez", () => {
    expect(normalizeProjectPageEditorIds(undefined)).toEqual({
      pages: [],
      changed: false,
    });
  });
});
