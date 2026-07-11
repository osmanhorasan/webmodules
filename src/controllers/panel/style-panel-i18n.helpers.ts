/**
 * @fileoverview Stil paneli i18n yardımcıları
 * @module panel/style-panel-i18n
 */
import { getMessages } from "../../i18n";
import type { StyleSectionId } from "../html/element-style.controllers";

const CSS_PROP_TO_FIELD_KEY: Record<string, string> = {
  display: "display",
  position: "position",
  overflow: "overflow",
  "z-index": "zIndex",
  width: "width",
  height: "height",
  "min-width": "minWidth",
  "max-width": "maxWidth",
  "min-height": "minHeight",
  "max-height": "maxHeight",
  padding: "padding",
  margin: "margin",
  "font-size": "fontSize",
  "font-weight": "fontWeight",
  "font-family": "fontFamily",
  "line-height": "lineHeight",
  "letter-spacing": "letterSpacing",
  "text-align": "textAlign",
  "text-decoration": "textDecoration",
  color: "color",
  "background-color": "backgroundColor",
  "border-radius": "borderRadius",
  "border-width": "borderWidth",
  "border-style": "borderStyle",
  "border-color": "borderColor",
  "border-top-left-radius": "topLeft",
  "border-top-right-radius": "topRight",
  "border-bottom-right-radius": "bottomRight",
  "border-bottom-left-radius": "bottomLeft",
  "border-top-width": "top",
  "border-right-width": "right",
  "border-bottom-width": "bottom",
  "border-left-width": "left",
  "border-top-color": "top",
  "border-right-color": "right",
  "border-bottom-color": "bottom",
  "border-left-color": "left",
  opacity: "opacity",
  "box-shadow": "boxShadow",
  cursor: "cursor",
  gap: "gap",
  "row-gap": "rowGap",
  "column-gap": "columnGap",
  "grid-template-columns": "gridColumns",
  "grid-template-rows": "gridRows",
  filter: "filter",
  transition: "transition",
  transform: "transform",
};

export function getStyleSectionTitle(sectionId: StyleSectionId): string {
  const s = getMessages().stylePanel.sections as Record<string, string>;
  return s[sectionId] ?? sectionId;
}

export function getStyleFieldLabel(cssPropOrKey: string): string {
  const key = CSS_PROP_TO_FIELD_KEY[cssPropOrKey] ?? cssPropOrKey;
  const fields = getMessages().stylePanel.fields as Record<string, string>;
  return fields[key] ?? cssPropOrKey;
}
