/**
 * @fileoverview Stil alanı modified / inherit state yardımcıları
 * @module ui/style-controls/field-state
 */
import type { HTMLElementTypes } from "../../../modules/html/index";
import type { StyleEditPreset } from "../../html/responsive-style.helpers";
import {
  isPropertyModifiedOnLayer,
  resolveEffectiveStyle,
  styleEditPresetToViewport,
} from "../../html/responsive-style.helpers";
import { readStyleProperty } from "../../html/inline-style.helpers";
import type { StyleFieldDef } from "../../html/element-style.controllers";

export function isFieldModified(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  field: StyleFieldDef,
): boolean {
  return isPropertyModifiedOnLayer(element, editPreset, field.cssProp);
}

export function isFieldInherited(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  field: StyleFieldDef,
): boolean {
  if (editPreset === "base") return false;
  if (isPropertyModifiedOnLayer(element, editPreset, field.cssProp)) return false;
  const viewport = styleEditPresetToViewport(editPreset);
  const effective = readStyleProperty(
    resolveEffectiveStyle(element, viewport),
    field.cssProp,
  );
  return Boolean(effective.trim());
}

export function isSectionModified(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  fields: readonly StyleFieldDef[],
): boolean {
  return fields.some((field) => isFieldModified(element, editPreset, field));
}

export function isAnyPropModified(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  cssProps: readonly string[],
): boolean {
  return cssProps.some((prop) => isPropertyModifiedOnLayer(element, editPreset, prop));
}

export function isAnyPropInherited(
  element: HTMLElementTypes,
  editPreset: StyleEditPreset,
  cssProps: readonly string[],
): boolean {
  if (editPreset === "base") return false;
  if (cssProps.some((prop) => isPropertyModifiedOnLayer(element, editPreset, prop))) {
    return false;
  }
  const viewport = styleEditPresetToViewport(editPreset);
  const effective = resolveEffectiveStyle(element, viewport);
  return cssProps.some((prop) => Boolean(readStyleProperty(effective, prop).trim()));
}
