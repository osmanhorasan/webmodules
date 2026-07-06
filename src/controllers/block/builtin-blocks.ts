/**
 * @fileoverview Built-in HTML primitive blok tanımları
 * @module block/builtin
 */
import type { BlockDefinition } from "../../modules/block/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/index";
import { LAYOUT_COLUMN_BLOCK_DEFINITIONS } from "./layout-column-blocks";

function containerBlock(
  id: string,
  label: string,
  tag: "div" | "section" | "form" | "nav" | "header" | "footer",
  category: BlockDefinition["category"],
  paletteOrder: number,
  extraChildren?: readonly HTMLElementTypes[],
): BlockDefinition {
  return {
    id,
    sourceType: "html",
    label,
    category,
    paletteOrder,
    htmlTemplate:
      extraChildren && extraChildren.length > 0
        ? HTMLElementControllers.create(tag, {
            children: extraChildren as unknown as readonly HTMLElement[],
          })
        : HTMLElementControllers.create(tag),
  };
}

export const BUILTIN_BLOCK_DEFINITIONS: readonly BlockDefinition[] = [
  ...LAYOUT_COLUMN_BLOCK_DEFINITIONS,
  containerBlock("block-div", "Div", "div", "layout", 20),
  containerBlock("block-section", "Section", "section", "layout", 21),
  containerBlock("block-header", "Header", "header", "layout", 22),
  containerBlock("block-footer", "Footer", "footer", "layout", 23),
  {
    id: "block-h1",
    sourceType: "html",
    label: "Heading 1",
    category: "content",
    paletteOrder: 0,
    htmlTemplate: HTMLElementControllers.create("h1", { content: "Başlık" }),
  },
  {
    id: "block-h2",
    sourceType: "html",
    label: "Heading 2",
    category: "content",
    paletteOrder: 1,
    htmlTemplate: HTMLElementControllers.create("h2", { content: "Alt başlık" }),
  },
  {
    id: "block-p",
    sourceType: "html",
    label: "Paragraph",
    category: "content",
    paletteOrder: 2,
    htmlTemplate: HTMLElementControllers.create("p", { content: "Paragraf metni" }),
  },
  {
    id: "block-span",
    sourceType: "html",
    label: "Span",
    category: "content",
    paletteOrder: 3,
    htmlTemplate: HTMLElementControllers.create("span", { content: "Metin" }),
  },
  {
    id: "block-button",
    sourceType: "html",
    label: "Button",
    category: "form",
    paletteOrder: 0,
    htmlTemplate: HTMLElementControllers.create("button", {
      content: "Button",
      attributes: { type: "button" },
    }),
  },
  {
    id: "block-input",
    sourceType: "html",
    label: "Input",
    category: "form",
    paletteOrder: 1,
    htmlTemplate: HTMLElementControllers.create("input", {
      attributes: { type: "text", placeholder: "Metin girin" },
    }),
  },
  {
    id: "block-textarea",
    sourceType: "html",
    label: "Textarea",
    category: "form",
    paletteOrder: 2,
    htmlTemplate: HTMLElementControllers.create("textarea", {
      attributes: { placeholder: "Metin girin", rows: 4 },
    }),
  },
  containerBlock("block-form", "Form", "form", "form", 3),
  {
    id: "block-img",
    sourceType: "html",
    label: "Image",
    category: "media",
    paletteOrder: 0,
    htmlTemplate: HTMLElementControllers.create("img", {
      attributes: { src: "https://placehold.co/400x200", alt: "Görsel" },
    }),
  },
  {
    id: "block-video",
    sourceType: "html",
    label: "Video",
    category: "media",
    paletteOrder: 1,
    htmlTemplate: HTMLElementControllers.create("video", {
      attributes: { controls: true },
    }),
  },
  {
    id: "block-a",
    sourceType: "html",
    label: "Link",
    category: "navigation",
    paletteOrder: 0,
    htmlTemplate: HTMLElementControllers.create("a", {
      content: "Link",
      attributes: { href: "#" },
    }),
  },
  containerBlock("block-nav", "Nav", "nav", "navigation", 1),
];
