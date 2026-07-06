/**
 * @fileoverview Element görsel stil editörü alanları
 * @module html/element-style
 */
import type { ElementPropertyField } from "../../modules/html/element-schema.types";
import type { HTMLElementTypes } from "../../modules/html/index";

const STYLE_SECTION = "Stil";

function readInlineStyle(element: HTMLElementTypes, prop: string): string {
  const style = (element.attributes as Record<string, unknown> | undefined)?.style;
  if (typeof style !== "string") return "";
  const match = style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i"));
  return match?.[1]?.trim() ?? "";
}

export namespace ElementStyleController {
  export function buildStyleFields(element: HTMLElementTypes): ElementPropertyField[] {
    const tag = String(element.tag).toLowerCase();
    const isText = ["p", "h1", "h2", "h3", "h4", "h5", "h6", "span", "a", "button"].includes(tag);
    const isContainer = ["div", "section", "header", "footer", "nav"].includes(tag);

    const fields: ElementPropertyField[] = [
      {
        path: "attributes.style.padding",
        label: "Padding",
        type: "string",
        section: STYLE_SECTION,
        placeholder: "ör. 1rem",
      },
      {
        path: "attributes.style.margin",
        label: "Margin",
        type: "string",
        section: STYLE_SECTION,
        placeholder: "ör. 0 auto",
      },
      {
        path: "attributes.style.backgroundColor",
        label: "Arka plan",
        type: "string",
        section: STYLE_SECTION,
        placeholder: "ör. #ffffff",
      },
    ];

    if (isText) {
      fields.push(
        {
          path: "attributes.style.fontSize",
          label: "Yazı boyutu",
          type: "string",
          section: STYLE_SECTION,
          placeholder: "ör. 1rem",
        },
        {
          path: "attributes.style.fontWeight",
          label: "Kalınlık",
          type: "select",
          section: STYLE_SECTION,
          options: [
            { label: "(Varsayılan)", value: "" },
            { label: "Normal", value: "400" },
            { label: "Orta", value: "500" },
            { label: "Kalın", value: "700" },
          ],
        },
        {
          path: "attributes.style.textAlign",
          label: "Hizalama",
          type: "select",
          section: STYLE_SECTION,
          options: [
            { label: "(Varsayılan)", value: "" },
            { label: "Sol", value: "left" },
            { label: "Orta", value: "center" },
            { label: "Sağ", value: "right" },
          ],
        },
        {
          path: "attributes.style.color",
          label: "Metin rengi",
          type: "string",
          section: STYLE_SECTION,
          placeholder: "ör. #111827",
        },
      );
    }

    if (isContainer) {
      fields.push(
        {
          path: "attributes.style.display",
          label: "Display",
          type: "select",
          section: STYLE_SECTION,
          options: [
            { label: "(Varsayılan)", value: "" },
            { label: "Flex", value: "flex" },
            { label: "Block", value: "block" },
            { label: "Grid", value: "grid" },
          ],
        },
        {
          path: "attributes.style.gap",
          label: "Gap",
          type: "string",
          section: STYLE_SECTION,
          placeholder: "ör. 1rem",
        },
        {
          path: "attributes.style.justifyContent",
          label: "Justify",
          type: "select",
          section: STYLE_SECTION,
          options: [
            { label: "(Varsayılan)", value: "" },
            { label: "Başlangıç", value: "flex-start" },
            { label: "Orta", value: "center" },
            { label: "Aralıklı", value: "space-between" },
          ],
        },
      );
    }

    return fields;
  }

  export function getStyleValues(element: HTMLElementTypes): Record<string, string> {
    return {
      "attributes.style.padding": readInlineStyle(element, "padding"),
      "attributes.style.margin": readInlineStyle(element, "margin"),
      "attributes.style.backgroundColor": readInlineStyle(element, "background-color"),
      "attributes.style.fontSize": readInlineStyle(element, "font-size"),
      "attributes.style.fontWeight": readInlineStyle(element, "font-weight"),
      "attributes.style.textAlign": readInlineStyle(element, "text-align"),
      "attributes.style.color": readInlineStyle(element, "color"),
      "attributes.style.display": readInlineStyle(element, "display"),
      "attributes.style.gap": readInlineStyle(element, "gap"),
      "attributes.style.justifyContent": readInlineStyle(element, "justify-content"),
    };
  }

  export function applyStylePatch(
    element: HTMLElementTypes,
    path: string,
    value: unknown,
  ): HTMLElementTypes {
    if (!path.startsWith("attributes.style.")) return element;
    const prop = path.slice("attributes.style.".length);
    const cssProp = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    const attrs = { ...(element.attributes ?? {}) } as Record<string, unknown>;
    const current = typeof attrs.style === "string" ? attrs.style : "";
    const without = current
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part && !part.toLowerCase().startsWith(`${cssProp}:`))
      .join("; ");
    const nextValue = String(value ?? "").trim();
    attrs.style = nextValue
      ? `${without}${without ? "; " : ""}${cssProp}: ${nextValue}`
      : without || undefined;
    return { ...element, attributes: attrs as HTMLElementTypes["attributes"] };
  }
}
