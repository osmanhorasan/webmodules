/**
 * @fileoverview Stil alanı modified state yardımcıları
 * @module ui/style-controls/field-state
 */
import type { HTMLElementTypes } from "../../../modules/html/index";
import type { StyleEditPreset } from "../../html/responsive-style.helpers";
import { isPropertyModifiedOnLayer } from "../../html/responsive-style.helpers";
import type { StyleFieldDef } from "../../html/element-style.controllers";

export function isFieldModified(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  field: StyleFieldDef,
): boolean {
  return isPropertyModifiedOnLayer(element, editPreset, field.cssProp);
}

export function isSectionModified(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  fields: readonly StyleFieldDef[],
): boolean {
  return fields.some((field) => isFieldModified(element, editPreset, field));
}
