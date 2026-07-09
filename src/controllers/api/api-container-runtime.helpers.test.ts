import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import JsonConverter from "../common/bundle";
import {
  BIND_FIELD_ATTR,
  BIND_MODE_ATTR,
  BIND_TARGET_ATTR,
} from "../component/component-bind.helpers";
import {
  applyContainerPayloadToDom,
  applyBindingsToSubtree,
  applyListBindingsToRoot,
  resolveContainerElementTree,
} from "./api-container-runtime.helpers";
import type { HTMLElementTypes } from "../../modules/html/index";

function renderElement(element: HTMLElementTypes): HTMLElement {
  const dom = new JSDOM("<div id='host'></div>");
  const host = dom.window.document.getElementById("host")!;
  JsonConverter.renderAll([element], host);
  return host.firstElementChild as HTMLElement;
}

describe("applyContainerPayloadToDom editor preview", () => {
  const product = {
    title: "Test Ürün",
    price: 42.5,
    image: "https://example.com/product.jpg",
  };

  it("applyBindingsToSubtree sets img src directly", () => {
    const dom = new JSDOM(
      `<div><img data-wm-bind-mode="api" data-wm-bind-field="image" data-wm-bind-target="src" src="https://placehold.co/400x200"></div>`,
    );
    const root = dom.window.document.querySelector("div") as HTMLElement;
    const img = root.querySelector("img") as HTMLElement;

    expect(img.getAttribute(BIND_MODE_ATTR)).toBe("api");
    expect(
      root.querySelectorAll(`[${BIND_MODE_ATTR}="api"][${BIND_FIELD_ATTR}]`).length,
    ).toBe(1);

    applyBindingsToSubtree(root, product);

    expect(img.getAttribute("src")).toBe(product.image);
  });

  it("applies bind attributes on a manual dom tree", () => {
    const dom = new JSDOM(
      `<div><img data-wm-bind-mode="api" data-wm-bind-field="image" data-wm-bind-target="src" src="https://placehold.co/400x200"><p data-wm-bind-mode="api" data-wm-bind-field="price">Paragraf metni</p></div>`,
    );
    const root = dom.window.document.querySelector("div") as HTMLElement;

    applyContainerPayloadToDom(root, [product], { editorPreview: true });

    expect(root.querySelector("img")?.getAttribute("src")).toBe(product.image);
    expect(root.querySelector("p")?.textContent).toBe("42.5");
  });

  it("binds array data when no wm-row list template exists", () => {
    const root = renderElement({
      tag: "div",
      attributes: { class: "wm-editor-block" },
      children: [
        {
          tag: "img",
          attributes: {
            [BIND_MODE_ATTR]: "api",
            [BIND_FIELD_ATTR]: "image",
            [BIND_TARGET_ATTR]: "src",
            src: "https://placehold.co/400x200",
          },
        },
        {
          tag: "p",
          attributes: {
            [BIND_MODE_ATTR]: "api",
            [BIND_FIELD_ATTR]: "price",
            [BIND_TARGET_ATTR]: "content",
          },
          content: "Paragraf metni",
        },
      ],
    });

    applyContainerPayloadToDom(root, [product, product], { editorPreview: true });

    expect(root.querySelector("img")?.getAttribute("src")).toBe(product.image);
    expect(root.querySelector("p")?.textContent).toBe("42.5");
  });

  it("binds array data through nested wm-row template", () => {
    const root = renderElement({
      tag: "div",
      attributes: { class: "wm-editor-block" },
      children: [
        {
          tag: "div",
          attributes: { class: "wm-row" },
          children: [
            {
              tag: "img",
              attributes: {
                [BIND_MODE_ATTR]: "api",
                [BIND_FIELD_ATTR]: "image",
                [BIND_TARGET_ATTR]: "src",
              },
            },
            {
              tag: "p",
              attributes: {
                [BIND_MODE_ATTR]: "api",
                [BIND_FIELD_ATTR]: "title",
                [BIND_TARGET_ATTR]: "content",
              },
            },
          ],
        },
      ],
    });

    applyContainerPayloadToDom(root, [product], { editorPreview: true });

    expect(root.querySelector("img")?.getAttribute("src")).toBe(product.image);
    expect(root.querySelector("p")?.textContent).toBe(product.title);
  });

  it("clones root for each list item when no wm-row template exists (full preview)", () => {
    const dom = new JSDOM(`<div id="host"></div>`);
    const host = dom.window.document.getElementById("host")!;
    JsonConverter.renderAll(
      [
        {
          tag: "div",
          attributes: { class: "wm-editor-block" },
          children: [
            {
              tag: "img",
              attributes: {
                [BIND_MODE_ATTR]: "api",
                [BIND_FIELD_ATTR]: "image",
                [BIND_TARGET_ATTR]: "src",
              },
            },
            {
              tag: "p",
              attributes: {
                [BIND_MODE_ATTR]: "api",
                [BIND_FIELD_ATTR]: "title",
                [BIND_TARGET_ATTR]: "content",
              },
              content: "Paragraf metni",
            },
          ],
        },
      ],
      host,
    );
    const root = host.firstElementChild as HTMLElement;

    applyListBindingsToRoot(root, [
      { title: "Ürün A", image: "https://example.com/a.jpg" },
      { title: "Ürün B", image: "https://example.com/b.jpg" },
    ]);

    const cards = host.querySelectorAll(":scope > div");
    expect(cards.length).toBe(2);
    expect(cards[0]?.querySelector("p")?.textContent).toBe("Ürün A");
    expect(cards[1]?.querySelector("img")?.getAttribute("src")).toBe("https://example.com/b.jpg");
  });

  it("does not treat API container with wm-row as the list template", () => {
    const root = renderElement({
      tag: "div",
      attributes: {
        class: "wm-row wm-editor-block",
        "data-wm-api-endpoint": "api-products",
      },
      children: [
        {
          tag: "div",
          attributes: { class: "wm-row" },
          children: [
            {
              tag: "img",
              attributes: {
                [BIND_MODE_ATTR]: "api",
                [BIND_FIELD_ATTR]: "image",
                [BIND_TARGET_ATTR]: "src",
                src: "https://placehold.co/400x200",
              },
            },
            {
              tag: "p",
              attributes: {
                [BIND_MODE_ATTR]: "api",
                [BIND_FIELD_ATTR]: "title",
                [BIND_TARGET_ATTR]: "content",
              },
              content: "Paragraf metni",
            },
          ],
        },
      ],
    });

    applyContainerPayloadToDom(
      root,
      [
        { title: "Ürün A", image: "https://example.com/a.jpg" },
        { title: "Ürün B", image: "https://example.com/b.jpg" },
      ],
      { editorPreview: false },
    );

    expect(root.querySelectorAll(".wm-row").length).toBe(2);
    expect(root.innerHTML).toContain("Ürün A");
    expect(root.innerHTML).toContain("Ürün B");
    expect(root.innerHTML).not.toContain("Paragraf metni");
    expect(root.innerHTML).not.toContain("placehold.co/400x200");
  });

  it("resolves flat API container without wm-row child via model tree", async () => {
    const rootNode: HTMLElementTypes = {
      tag: "div",
      attributes: {
        class: "wm-editor-block",
        "data-wm-api-endpoint": "api-products",
        style: "display:grid",
      } as Record<string, unknown>,
      children: [
        {
          tag: "img",
          attributes: {
            [BIND_MODE_ATTR]: "api",
            [BIND_FIELD_ATTR]: "image",
            [BIND_TARGET_ATTR]: "src",
            src: "https://placehold.co/400x200",
          } as Record<string, unknown>,
        },
        {
          tag: "p",
          attributes: {
            [BIND_MODE_ATTR]: "api",
            [BIND_FIELD_ATTR]: "title",
            [BIND_TARGET_ATTR]: "content",
          } as Record<string, unknown>,
          content: "Paragraf metni",
        },
      ],
    };

    const resolved = await resolveContainerElementTree(rootNode, [
      { title: "Fjallraven", image: "https://example.com/bag.png" },
      { title: "Tee", image: "https://example.com/tee.png" },
    ]);

    expect(Array.isArray(resolved)).toBe(true);
    const clones = resolved as HTMLElementTypes[];
    expect(clones).toHaveLength(2);
    expect(clones[0]?.children?.[1]?.content).toBe("Fjallraven");
    expect(JSON.stringify(clones)).not.toContain("Paragraf metni");
  });
});
