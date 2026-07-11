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

function withEditorId(
  element: HTMLElementTypes,
  elementId: string,
  extra?: Record<string, unknown>,
): HTMLElementTypes {
  return {
    ...element,
    attributes: {
      ...(element.attributes as Record<string, unknown> | undefined),
      ...extra,
      "data-wm-element-id": elementId,
      class: mergeEditorClass(
        (element.attributes as Record<string, unknown> | undefined)?.class,
      ),
    } as HTMLElementTypes["attributes"],
  };
}

function mergeEditorClass(existing: unknown): string {
  const current = typeof existing === "string" ? existing : "";
  return current.includes("wm-editor-block")
    ? current
    : `${current} wm-editor-block`.trim();
}

function bindFieldWithId(
  elementId: string,
  tag: keyof HTMLElementTagNameMap,
  field: string,
  target: "content" | "src" = "content",
  attrs?: Record<string, unknown>,
): HTMLElementTypes {
  return withEditorId(bindField(tag, field, target, attrs), elementId);
}

/** FakeStore ürün listesi API'sine bağlı demo kart şablonu */
export function buildDemoPageContent(productsEndpointId: ID): readonly HTMLElementTypes[] {
  const card = withEditorId(
    HTMLElementControllers.create("div", {
      attributes: {
        class: "wm-row wm-editor-block",
        style: ROW_STYLE,
      } as Record<string, unknown>,
      children: [
        bindFieldWithId("demo-api-img", "img", "image", "src", {
          alt: "Ürün",
          style: "width:120px;height:120px;object-fit:contain;border-radius:8px",
        }),
        withEditorId(
          HTMLElementControllers.create("div", {
            attributes: {
              class: "wm-col",
              style: "flex:1 1 0;min-width:0",
            } as Record<string, unknown>,
            children: [
              bindFieldWithId("demo-api-title", "h3", "title", "content", {
                style: "margin:0 0 0.5rem;font-size:1rem",
              }),
              bindFieldWithId("demo-api-desc", "p", "description", "content", {
                style: "margin:0 0 0.5rem;font-size:0.875rem;color:#666",
              }),
              bindFieldWithId("demo-api-price", "p", "price", "content", {
                style: "margin:0;font-weight:bold;font-size:1.125rem",
              }),
            ] as unknown as readonly HTMLElement[],
          }),
          "demo-api-col",
        ),
      ] as unknown as readonly HTMLElement[],
    }),
    "demo-api-row",
  );

  const container = withEditorId(
    HTMLElementControllers.create("div", {
      attributes: {
        class: "wm-editor-block",
        [CONTENT_API_ENDPOINT_ATTR]: String(productsEndpointId),
        style: "width:100%;box-sizing:border-box",
      } as Record<string, unknown>,
      children: [card] as unknown as readonly HTMLElement[],
    }),
    "demo-api-products",
    { "data-wm-droppable": "true" },
  );

  return [container];
}
