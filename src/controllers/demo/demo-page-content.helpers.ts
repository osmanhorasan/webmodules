/**
 * @fileoverview Demo proje sayfa içeriği
 * @module demo/page-content
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { CONTENT_API_ENDPOINT_ATTR } from "../api/content-api-runtime.controllers";
import {
  BIND_FIELD_ATTR,
  BIND_MODE_ATTR,
  BIND_TARGET_ATTR,
} from "../component/component-bind.helpers";

const ROW_STYLE =
  "display:flex;flex-wrap:wrap;gap:1rem;width:100%;box-sizing:border-box;padding:1rem";

function bindField(
  tag: keyof HTMLElementTagNameMap,
  field: string,
  target: "content" | "src" = "content",
  attrs?: Record<string, unknown>,
): HTMLElementTypes {
  return HTMLElementControllers.create(tag, {
    attributes: {
      ...attrs,
      [BIND_MODE_ATTR]: "api",
      [BIND_FIELD_ATTR]: field,
      [BIND_TARGET_ATTR]: target,
    } as Record<string, unknown>,
  });
}

/** FakeStore ürün listesi API'sine bağlı demo kart şablonu */
export function buildDemoPageContent(productsEndpointId: ID): readonly HTMLElementTypes[] {
  const card = HTMLElementControllers.create("div", {
    attributes: {
      class: "wm-row wm-editor-block",
      style: ROW_STYLE,
    } as Record<string, unknown>,
    children: [
      bindField("img", "image", "src", {
          alt: "Ürün",
          style: "width:120px;height:120px;object-fit:contain;border-radius:8px",
        }),
      HTMLElementControllers.create("div", {
        attributes: { class: "wm-col", style: "flex:1 1 0;min-width:0" } as Record<
          string,
          unknown
        >,
        children: [
          bindField("h3", "title", "content", {
            style: "margin:0 0 0.5rem;font-size:1rem",
          }),
          bindField("p", "description", "content", {
            style: "margin:0 0 0.5rem;font-size:0.875rem;color:#666",
          }),
          bindField("p", "price", "content", {
            style: "margin:0;font-weight:bold;font-size:1.125rem",
          }),
        ] as unknown as readonly HTMLElement[],
      }),
    ] as unknown as readonly HTMLElement[],
  });

  const container = HTMLElementControllers.create("div", {
    attributes: {
      class: "wm-row wm-editor-block",
      [CONTENT_API_ENDPOINT_ATTR]: String(productsEndpointId),
      style: "width:100%;box-sizing:border-box",
    } as Record<string, unknown>,
    children: [card] as unknown as readonly HTMLElement[],
  });

  return [container];
}
