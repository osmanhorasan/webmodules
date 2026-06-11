/**
 * @fileoverview HTML tag → özellik şeması kaydı
 * @module html/element-schema
 */
import { BLOCK_ELEMENT_ATTR } from "../block/block.types";
import type { ElementPropertyField, ElementTagSchema } from "./element-schema.types";

export const VOID_HTML_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const COMMON_FIELDS: readonly ElementPropertyField[] = [
  {
    path: "tag",
    label: "Tag",
    type: "string",
    section: "Genel",
    readOnly: true,
  },
  {
    path: `attributes.${BLOCK_ELEMENT_ATTR}`,
    label: "Element ID",
    type: "string",
    section: "Genel",
    readOnly: true,
  },
  {
    path: "attributes.class",
    label: "Class",
    type: "string",
    section: "Genel",
    placeholder: "class-name",
  },
  {
    path: "attributes.id",
    label: "HTML ID",
    type: "string",
    section: "Genel",
    placeholder: "element-id",
  },
];

const CONTENT_FIELD: ElementPropertyField = {
  path: "content",
  label: "İçerik",
  type: "textarea",
  section: "İçerik",
};

function attr(
  name: string,
  label: string,
  section = "Özellikler",
  extra?: Partial<ElementPropertyField>,
): ElementPropertyField {
  return {
    path: `attributes.${name}`,
    label,
    type: "string",
    section,
    ...extra,
  };
}

function schema(tag: string, extra: readonly ElementPropertyField[]): ElementTagSchema {
  return {
    tag,
    fields: [...COMMON_FIELDS, ...extra],
  };
}

const TAG_SCHEMAS: Record<string, ElementTagSchema> = {
  div: schema("div", [CONTENT_FIELD]),
  section: schema("section", [CONTENT_FIELD]),
  article: schema("article", [CONTENT_FIELD]),
  header: schema("header", [CONTENT_FIELD]),
  footer: schema("footer", [CONTENT_FIELD]),
  main: schema("main", [CONTENT_FIELD]),
  nav: schema("nav", [CONTENT_FIELD]),
  aside: schema("aside", [CONTENT_FIELD]),
  p: schema("p", [CONTENT_FIELD]),
  span: schema("span", [CONTENT_FIELD]),
  label: schema("label", [CONTENT_FIELD]),
  h1: schema("h1", [CONTENT_FIELD]),
  h2: schema("h2", [CONTENT_FIELD]),
  h3: schema("h3", [CONTENT_FIELD]),
  h4: schema("h4", [CONTENT_FIELD]),
  h5: schema("h5", [CONTENT_FIELD]),
  h6: schema("h6", [CONTENT_FIELD]),
  img: schema("img", [
    attr("src", "Kaynak", "Medya", { type: "asset", placeholder: "https://..." }),
    attr("alt", "Alt metin", "Medya"),
    attr("width", "Genişlik", "Medya"),
    attr("height", "Yükseklik", "Medya"),
    {
      path: "attributes.loading",
      label: "Loading",
      type: "select",
      section: "Medya",
      options: [
        { label: "—", value: "" },
        { label: "lazy", value: "lazy" },
        { label: "eager", value: "eager" },
      ],
    },
  ]),
  a: schema("a", [
    attr("href", "Href", "Bağlantı", { type: "path", placeholder: "/" }),
    attr("target", "Target", "Bağlantı"),
    attr("rel", "Rel", "Bağlantı"),
    CONTENT_FIELD,
  ]),
  button: schema("button", [
    {
      path: "attributes.type",
      label: "Type",
      type: "select",
      section: "Özellikler",
      options: [
        { label: "button", value: "button" },
        { label: "submit", value: "submit" },
        { label: "reset", value: "reset" },
      ],
    },
    CONTENT_FIELD,
  ]),
  input: schema("input", [
    {
      path: "attributes.type",
      label: "Type",
      type: "select",
      section: "Özellikler",
      options: [
        { label: "text", value: "text" },
        { label: "email", value: "email" },
        { label: "password", value: "password" },
        { label: "number", value: "number" },
        { label: "checkbox", value: "checkbox" },
        { label: "radio", value: "radio" },
        { label: "file", value: "file" },
        { label: "hidden", value: "hidden" },
      ],
    },
    attr("name", "Name"),
    attr("placeholder", "Placeholder"),
    attr("value", "Value"),
    {
      path: "attributes.required",
      label: "Required",
      type: "boolean",
      section: "Özellikler",
    },
  ]),
  textarea: schema("textarea", [
    attr("name", "Name"),
    attr("placeholder", "Placeholder"),
    attr("rows", "Rows", "Özellikler", { type: "number" }),
    CONTENT_FIELD,
  ]),
  video: schema("video", [
    attr("src", "Kaynak", "Medya", { type: "asset", placeholder: "https://..." }),
    {
      path: "attributes.controls",
      label: "Controls",
      type: "boolean",
      section: "Medya",
    },
  ]),
  audio: schema("audio", [
    attr("src", "Kaynak", "Medya", { type: "asset", placeholder: "https://..." }),
    {
      path: "attributes.controls",
      label: "Controls",
      type: "boolean",
      section: "Medya",
    },
  ]),
  form: schema("form", [
    attr("action", "Action", "Form", { type: "path" }),
    {
      path: "attributes.method",
      label: "Method",
      type: "select",
      section: "Form",
      options: [
        { label: "GET", value: "get" },
        { label: "POST", value: "post" },
      ],
    },
  ]),
};

const FALLBACK_CONTENT_TAGS = new Set([
  "div",
  "section",
  "article",
  "header",
  "footer",
  "main",
  "nav",
  "aside",
  "p",
  "span",
  "label",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "a",
  "button",
  "textarea",
]);

export function getSchemaForTag(tag: string): ElementTagSchema {
  const normalized = tag.toLowerCase();
  const existing = TAG_SCHEMAS[normalized];
  if (existing) return existing;

  const extra: ElementPropertyField[] = [];
  if (!VOID_HTML_TAGS.has(normalized) && FALLBACK_CONTENT_TAGS.has(normalized)) {
    extra.push(CONTENT_FIELD);
  } else if (!VOID_HTML_TAGS.has(normalized)) {
    extra.push(CONTENT_FIELD);
  }

  return schema(normalized, extra);
}

export function getRegisteredTagSchemas(): readonly ElementTagSchema[] {
  return Object.values(TAG_SCHEMAS);
}
