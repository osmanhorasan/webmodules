/**
 * @fileoverview Hazır sayfa şablon blokları
 * @module demo/starter-templates
 */
import type { BlockDefinition } from "../../modules/block/index";
import type { ID } from "../../modules/common/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { CONTENT_API_ENDPOINT_ATTR } from "../api/content-api-runtime.controllers";
import {
  BIND_FIELD_ATTR,
  BIND_MODE_ATTR,
  BIND_TARGET_ATTR,
} from "../component/component-bind.helpers";

function apiField(
  tag: keyof HTMLElementTagNameMap,
  field: string,
  target: "content" | "src" = "content",
  extra?: Record<string, unknown>,
): ReturnType<typeof HTMLElementControllers.create> {
  return HTMLElementControllers.create(tag, {
    attributes: {
      ...extra,
      [BIND_MODE_ATTR]: "api",
      [BIND_FIELD_ATTR]: field,
      [BIND_TARGET_ATTR]: target,
    } as Record<string, unknown>,
  });
}

/** Ürün listesi API şablonu — endpoint id placeholder ile */
export function createProductListTemplateBlock(productsEndpointId?: ID): BlockDefinition {
  const card = HTMLElementControllers.create("div", {
    attributes: {
      class: "wm-row",
      style: "display:flex;gap:1rem;padding:1rem;flex-wrap:wrap",
    } as Record<string, unknown>,
    children: [
      apiField("img", "image", "src", {
        alt: "Ürün",
        style: "width:100px;height:100px;object-fit:contain",
      }),
      HTMLElementControllers.create("div", {
        attributes: { style: "flex:1;min-width:0" } as Record<string, unknown>,
        children: [
          apiField("h3", "title", "content", { style: "margin:0 0 0.5rem" }),
          apiField("p", "price", "content", { style: "margin:0;font-weight:bold" }),
        ] as unknown as readonly HTMLElement[],
      }),
    ] as unknown as readonly HTMLElement[],
  });

  const containerAttrs: Record<string, unknown> = {
    class: "wm-row wm-editor-block",
    style: "width:100%",
  };
  if (productsEndpointId) {
    containerAttrs[CONTENT_API_ENDPOINT_ATTR] = String(productsEndpointId);
  }

  return {
    id: "template-product-list",
    sourceType: "html",
    label: "Ürün listesi (API)",
    category: "custom",
    paletteOrder: 0,
    description: "FakeStore /products endpoint ile liste kartı",
    htmlTemplate: HTMLElementControllers.create("div", {
      attributes: containerAttrs,
      children: [card] as unknown as readonly HTMLElement[],
    }),
  };
}

/** Blog listesi API şablonu — FakeStore /products ile uyumlu alanlar */
export function createBlogListTemplateBlock(productsEndpointId?: ID): BlockDefinition {
  const card = HTMLElementControllers.create("article", {
    attributes: {
      class: "wm-row",
      style:
        "display:flex;flex-direction:column;gap:0.5rem;padding:1rem;border:1px solid var(--wm-color-border, #e2e8f0);border-radius:8px",
    } as Record<string, unknown>,
    children: [
      apiField("h3", "title", "content", { style: "margin:0;font-size:1.125rem" }),
      apiField("p", "description", "content", {
        style: "margin:0;color:var(--wm-color-text-muted, #64748b);font-size:0.875rem",
      }),
      apiField("span", "category", "content", {
        style: "font-size:0.75rem;color:var(--wm-color-primary, #4f46e5)",
      }),
    ] as unknown as readonly HTMLElement[],
  });

  const containerAttrs: Record<string, unknown> = {
    class: "wm-row wm-editor-block",
    style: "width:100%;display:flex;flex-direction:column;gap:1rem",
  };
  if (productsEndpointId) {
    containerAttrs[CONTENT_API_ENDPOINT_ATTR] = String(productsEndpointId);
  }

  return {
    id: "template-blog-list",
    sourceType: "html",
    label: "Blog listesi (API)",
    category: "custom",
    paletteOrder: 2,
    description: "Başlık, özet ve kategori alanları — FakeStore /products uyumlu",
    htmlTemplate: HTMLElementControllers.create("div", {
      attributes: containerAttrs,
      children: [card] as unknown as readonly HTMLElement[],
    }),
  };
}

export const STARTER_TEMPLATE_BLOCKS: readonly BlockDefinition[] = [
  createProductListTemplateBlock(),
  {
    id: "template-hero",
    sourceType: "html",
    label: "Hero bölümü",
    category: "custom",
    paletteOrder: 1,
    description: "Başlık + CTA hero alanı",
    htmlTemplate: HTMLElementControllers.create("section", {
      attributes: {
        class: "wm-row",
        style:
          "padding:3rem 1.5rem;text-align:center;background:linear-gradient(135deg,#eef2ff,#f8fafc)",
      } as Record<string, unknown>,
      children: [
        HTMLElementControllers.create("div", {
          attributes: { class: "wm-col", style: "width:100%" } as Record<string, unknown>,
          children: [
            HTMLElementControllers.create("h1", { content: "Hoş geldiniz" }),
            HTMLElementControllers.create("p", {
              content: "Modern web sitenizi dakikalar içinde oluşturun.",
            }),
            HTMLElementControllers.create("button", {
              content: "Başlayın",
              attributes: { type: "button", style: "margin-top:1rem" } as Record<string, unknown>,
            }),
          ] as unknown as readonly HTMLElement[],
        }),
      ] as unknown as readonly HTMLElement[],
    }),
  },
  createBlogListTemplateBlock(),
];
