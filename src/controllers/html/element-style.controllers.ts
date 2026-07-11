/**
 * @fileoverview Element görsel stil editörü alan kataloğu
 * @module html/element-style
 */
import type { PropertyField } from "../ui/property-form/property-form.controllers";
import { UnitPickerController } from "../ui/unit-picker/unit-picker.controllers";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import {
  camelToCssProp,
  readStyleProperty,
} from "./inline-style.helpers";
import {
  type StyleEditPreset,
  patchStylePropertyOnLayer,
  readStylePropertyFromLayer,
  readBreakpointOverrides,
} from "./responsive-style.helpers";
import { resolveClassStyleMapForElement } from "./class-style-resolve.helpers";

export type StyleSectionId =
  | "layout"
  | "size"
  | "spacing"
  | "typography"
  | "colors"
  | "border"
  | "effects"
  | "flex";

export interface StyleFieldDef extends PropertyField {
  readonly cssProp: string;
  readonly sectionId: StyleSectionId;
}

export const STYLE_SECTION_LABELS: Record<StyleSectionId, string> = {
  layout: "Layout",
  size: "Boyut",
  spacing: "Space",
  typography: "Typography",
  colors: "Background",
  border: "Borders",
  effects: "Effects",
  flex: "Flex / Grid",
};

const SELECT_DEFAULT = { label: "(Varsayılan)", value: "" };

const SIZE_DIMENSION = UnitPickerController.toDimensionFieldExtra("size");
const SPACING_DIMENSION = UnitPickerController.toDimensionFieldExtra("spacing");
const TYPO_SIZE_DIMENSION = UnitPickerController.toDimensionFieldExtra("typography");
const BORDER_SIZE_DIMENSION = UnitPickerController.toDimensionFieldExtra("border");
const RADIUS_DIMENSION = UnitPickerController.toDimensionFieldExtra("radius");
const LINE_HEIGHT_DIMENSION = UnitPickerController.toDimensionFieldExtra("lineHeight");

function field(
  cssProp: string,
  label: string,
  sectionId: StyleSectionId,
  type: PropertyField["type"] = "string",
  extra?: Partial<PropertyField>,
): StyleFieldDef {
  const camel = cssProp.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  return {
    path: `style.${camel}`,
    cssProp,
    label,
    sectionId,
    section: STYLE_SECTION_LABELS[sectionId],
    type,
    ...extra,
  };
}

const LAYOUT_FIELDS: StyleFieldDef[] = [
  field("display", "Display", "layout", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Block", value: "block" },
      { label: "Flex", value: "flex" },
      { label: "Inline flex", value: "inline-flex" },
      { label: "Grid", value: "grid" },
      { label: "Inline grid", value: "inline-grid" },
      { label: "Inline", value: "inline" },
      { label: "Inline-block", value: "inline-block" },
      { label: "None", value: "none" },
    ],
  }),
  field("position", "Position", "layout", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Static", value: "static" },
      { label: "Relative", value: "relative" },
      { label: "Absolute", value: "absolute" },
      { label: "Fixed", value: "fixed" },
      { label: "Sticky", value: "sticky" },
    ],
  }),
  field("overflow", "Overflow", "layout", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Visible", value: "visible" },
      { label: "Hidden", value: "hidden" },
      { label: "Auto", value: "auto" },
      { label: "Scroll", value: "scroll" },
    ],
  }),
  field("z-index", "Z-index", "layout", "number", { placeholder: "1" }),
];

const SIZE_FIELDS: StyleFieldDef[] = [
  field("width", "Width", "size", "dimension", { ...SIZE_DIMENSION, placeholder: "100" }),
  field("height", "Height", "size", "dimension", { ...SIZE_DIMENSION, placeholder: "auto" }),
  field("min-width", "Min width", "size", "dimension", SIZE_DIMENSION),
  field("max-width", "Max width", "size", "dimension", SIZE_DIMENSION),
  field("min-height", "Min height", "size", "dimension", SIZE_DIMENSION),
  field("max-height", "Max height", "size", "dimension", SIZE_DIMENSION),
];

const SPACING_FIELDS: StyleFieldDef[] = [
  field("margin-top", "Margin top", "spacing", "string", { placeholder: "0" }),
  field("margin-right", "Margin right", "spacing", "string"),
  field("margin-bottom", "Margin bottom", "spacing", "string"),
  field("margin-left", "Margin left", "spacing", "string"),
  field("padding-top", "Padding top", "spacing", "string"),
  field("padding-right", "Padding right", "spacing", "string"),
  field("padding-bottom", "Padding bottom", "spacing", "string"),
  field("padding-left", "Padding left", "spacing", "string"),
];

const TYPOGRAPHY_FIELDS: StyleFieldDef[] = [
  field("font-size", "Font size", "typography", "dimension", {
    ...TYPO_SIZE_DIMENSION,
    placeholder: "1",
  }),
  field("font-weight", "Font weight", "typography", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Normal", value: "400" },
      { label: "Medium", value: "500" },
      { label: "Semibold", value: "600" },
      { label: "Bold", value: "700" },
    ],
  }),
  field("font-family", "Font family", "typography", "select", {
    options: [SELECT_DEFAULT],
  }),
  field("line-height", "Line height", "typography", "dimension", {
    ...LINE_HEIGHT_DIMENSION,
    placeholder: "1.5",
  }),
  field("letter-spacing", "Letter spacing", "typography", "dimension", {
    ...UnitPickerController.toDimensionFieldExtra("typography"),
    dimensionDefaultUnit: "em",
  }),
  field("text-align", "Text align", "typography", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Sol", value: "left" },
      { label: "Orta", value: "center" },
      { label: "Sağ", value: "right" },
      { label: "İki yana", value: "justify" },
    ],
  }),
  field("text-decoration", "Decoration", "typography", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "None", value: "none" },
      { label: "Underline", value: "underline" },
      { label: "Line-through", value: "line-through" },
    ],
  }),
  field("color", "Text color", "typography", "color", { themeTokens: "colors" }),
];

const COLOR_FIELDS: StyleFieldDef[] = [
  field("background-color", "Background", "colors", "color", { themeTokens: "colors" }),
  field("opacity", "Opacity", "effects", "number", { placeholder: "1" }),
];

const BORDER_FIELDS: StyleFieldDef[] = [
  field("border-width", "Border width", "border", "dimension", {
    ...BORDER_SIZE_DIMENSION,
    placeholder: "1",
  }),
  field("border-style", "Border style", "border", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Solid", value: "solid" },
      { label: "Dashed", value: "dashed" },
      { label: "Dotted", value: "dotted" },
      { label: "None", value: "none" },
    ],
  }),
  field("border-color", "Border color", "border", "color", { themeTokens: "colors" }),
  field("border-radius", "Radius", "border", "dimension", {
    ...RADIUS_DIMENSION,
    placeholder: "8",
  }),
];

const BORDER_RADIUS_CORNER_FIELDS: StyleFieldDef[] = [
  field("border-top-left-radius", "Top left", "border", "dimension", RADIUS_DIMENSION),
  field("border-top-right-radius", "Top right", "border", "dimension", RADIUS_DIMENSION),
  field("border-bottom-right-radius", "Bottom right", "border", "dimension", RADIUS_DIMENSION),
  field("border-bottom-left-radius", "Bottom left", "border", "dimension", RADIUS_DIMENSION),
];

const BORDER_WIDTH_SIDE_FIELDS: StyleFieldDef[] = [
  field("border-top-width", "Top", "border", "dimension", BORDER_SIZE_DIMENSION),
  field("border-right-width", "Right", "border", "dimension", BORDER_SIZE_DIMENSION),
  field("border-bottom-width", "Bottom", "border", "dimension", BORDER_SIZE_DIMENSION),
  field("border-left-width", "Left", "border", "dimension", BORDER_SIZE_DIMENSION),
];

const BORDER_COLOR_SIDE_FIELDS: StyleFieldDef[] = [
  field("border-top-color", "Top", "border", "color", { themeTokens: "colors" }),
  field("border-right-color", "Right", "border", "color", { themeTokens: "colors" }),
  field("border-bottom-color", "Bottom", "border", "color", { themeTokens: "colors" }),
  field("border-left-color", "Left", "border", "color", { themeTokens: "colors" }),
];

export const BORDER_ADVANCED_FIELDS: StyleFieldDef[] = [
  ...BORDER_RADIUS_CORNER_FIELDS,
  ...BORDER_WIDTH_SIDE_FIELDS,
  ...BORDER_COLOR_SIDE_FIELDS,
];

const EFFECT_FIELDS: StyleFieldDef[] = [
  field("box-shadow", "Box shadow", "effects", "string", {
    placeholder: "0 4px 12px rgba(0,0,0,0.1)",
  }),
  field("filter", "Filter", "effects", "string", {
    placeholder: "blur(4px)",
  }),
  field("transition", "Transition", "effects", "string", {
    placeholder: "all 0.2s ease",
  }),
  field("transform", "Transform", "effects", "string", {
    placeholder: "translateY(4px) scale(1.02)",
  }),
  field("cursor", "Cursor", "effects", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Auto", value: "auto" },
      { label: "Pointer", value: "pointer" },
      { label: "Default", value: "default" },
      { label: "Text", value: "text" },
      { label: "Not allowed", value: "not-allowed" },
    ],
  }),
];

const FLEX_FIELDS: StyleFieldDef[] = [
  field("flex-direction", "Direction", "flex", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Row", value: "row" },
      { label: "Row reverse", value: "row-reverse" },
      { label: "Column", value: "column" },
      { label: "Column reverse", value: "column-reverse" },
    ],
  }),
  field("flex-wrap", "Flex wrap", "flex", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "No wrap", value: "nowrap" },
      { label: "Wrap", value: "wrap" },
      { label: "Wrap reverse", value: "wrap-reverse" },
    ],
  }),
  field("justify-content", "Justify", "flex", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Start", value: "flex-start" },
      { label: "Center", value: "center" },
      { label: "End", value: "flex-end" },
      { label: "Space between", value: "space-between" },
      { label: "Space around", value: "space-around" },
      { label: "Space evenly", value: "space-evenly" },
    ],
  }),
  field("align-items", "Align", "flex", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Start", value: "flex-start" },
      { label: "Center", value: "center" },
      { label: "End", value: "flex-end" },
      { label: "Stretch", value: "stretch" },
      { label: "Baseline", value: "baseline" },
    ],
  }),
  field("align-content", "Align content", "flex", "select", {
    options: [
      SELECT_DEFAULT,
      { label: "Start", value: "flex-start" },
      { label: "Center", value: "center" },
      { label: "End", value: "flex-end" },
      { label: "Stretch", value: "stretch" },
    ],
  }),
  field("gap", "Gap", "flex", "dimension", {
    ...SPACING_DIMENSION,
    placeholder: "0",
  }),
  field("row-gap", "Row gap", "flex", "dimension", {
    ...SPACING_DIMENSION,
    placeholder: "0",
  }),
  field("column-gap", "Column gap", "flex", "dimension", {
    ...SPACING_DIMENSION,
    placeholder: "0",
  }),
  field("grid-template-columns", "Grid columns", "flex", "string", {
    placeholder: "1fr 1fr",
  }),
  field("grid-template-rows", "Grid rows", "flex", "string", {
    placeholder: "auto auto",
  }),
];

const ALL_FIELDS: StyleFieldDef[] = [
  ...LAYOUT_FIELDS,
  ...SIZE_FIELDS,
  ...SPACING_FIELDS,
  ...TYPOGRAPHY_FIELDS,
  ...COLOR_FIELDS,
  ...BORDER_FIELDS,
  ...BORDER_ADVANCED_FIELDS,
  ...EFFECT_FIELDS,
  ...FLEX_FIELDS,
];

const FIELD_BY_PATH = new Map(ALL_FIELDS.map((item) => [item.path, item]));

function isContainerTag(tag: string): boolean {
  return ["div", "section", "header", "footer", "nav", "main", "article", "aside"].includes(tag);
}

export type StyleCssResolver = (element: HTMLElementTypes) => string;

let classStyleCssResolver: StyleCssResolver | undefined;

/** Aynı seçim refresh'inde bölümler getStyleValues'ı tekrar tekrar çağırır — tek hesap yeterli */
let styleValuesBurstCache:
  | {
      readonly element: HTMLElementTypes;
      readonly editPreset: StyleEditPreset;
      readonly cssText: string;
      readonly classAttr: string;
      readonly inlineStyle: string;
      readonly breakpoints: string;
      readonly values: Record<string, string>;
    }
  | undefined;

function readAttrString(element: HTMLElementTypes, key: string): string {
  const attrs = element.attributes as Record<string, unknown> | undefined;
  const value = attrs?.[key];
  return typeof value === "string" ? value : "";
}

export namespace ElementStyleController {
  /** Class tabanlı CSS çözümlemesi için stylesheet sağlayıcı (Editor bağlar) */
  export function setClassStyleCssResolver(resolver?: StyleCssResolver): void {
    classStyleCssResolver = resolver;
    styleValuesBurstCache = undefined;
  }

  export function buildStyleFields(element: HTMLElementTypes): StyleFieldDef[] {
    const tag = String(element.tag).toLowerCase();
    const fields: StyleFieldDef[] = [
      ...LAYOUT_FIELDS,
      ...SIZE_FIELDS,
      ...SPACING_FIELDS,
      ...BORDER_FIELDS,
      ...EFFECT_FIELDS,
      ...COLOR_FIELDS.filter((item) => item.cssProp === "background-color"),
      ...TYPOGRAPHY_FIELDS,
    ];

    if (isContainerTag(tag)) {
      fields.push(...FLEX_FIELDS);
    }

    return fields;
  }

  export function getStyleValues(
    element: HTMLElementTypes,
    editPreset: StyleEditPreset,
    options?: { readonly stylesheetCss?: string },
  ): Record<string, string> {
    const cssText =
      options?.stylesheetCss ?? classStyleCssResolver?.(element) ?? "";
    const classAttr = readAttrString(element, "class");
    const inlineStyle = readAttrString(element, "style");
    const breakpoints = readAttrString(element, "data-wm-style-breakpoints");

    if (
      styleValuesBurstCache &&
      styleValuesBurstCache.element === element &&
      styleValuesBurstCache.editPreset === editPreset &&
      styleValuesBurstCache.cssText === cssText &&
      styleValuesBurstCache.classAttr === classAttr &&
      styleValuesBurstCache.inlineStyle === inlineStyle &&
      styleValuesBurstCache.breakpoints === breakpoints
    ) {
      return styleValuesBurstCache.values;
    }

    const classMap = cssText
      ? resolveClassStyleMapForElement(element, cssText)
      : {};

    const values: Record<string, string> = {};
    for (const def of ALL_FIELDS) {
      const fromLayer = readStylePropertyFromLayer(
        element,
        editPreset,
        def.cssProp,
      );
      values[def.path] =
        fromLayer.trim() ||
        classMap[def.cssProp] ||
        classMap[def.cssProp.toLowerCase()] ||
        "";
    }

    styleValuesBurstCache = {
      element,
      editPreset,
      cssText,
      classAttr,
      inlineStyle,
      breakpoints,
      values,
    };
    return values;
  }

  export function applyStylePatch(
    element: HTMLElementTypes,
    path: string,
    value: unknown,
    editPreset: StyleEditPreset = "base",
  ): HTMLElementTypes {
    const def = FIELD_BY_PATH.get(path);
    if (!def) {
      if (path.startsWith("style.")) {
        const prop = path.slice("style.".length);
        return patchStylePropertyOnLayer(element, editPreset, camelToCssProp(prop), value);
      }
      if (path.startsWith("attributes.style.")) {
        const prop = path.slice("attributes.style.".length);
        return patchStylePropertyOnLayer(element, editPreset, camelToCssProp(prop), value);
      }
      return element;
    }
    return patchStylePropertyOnLayer(element, editPreset, def.cssProp, value);
  }

  export function getBreakpointIndicators(
    element: HTMLElementTypes,
  ): Partial<Record<"mobile" | "tablet" | "desktop", boolean>> {
    const overrides = readBreakpointOverrides(element);
    return {
      mobile: Boolean(overrides.mobile?.trim()),
      tablet: Boolean(overrides.tablet?.trim()),
      desktop: Boolean(overrides.desktop?.trim()),
    };
  }

}

export function getStyleSections(): readonly StyleSectionId[] {
  return ["layout", "size", "spacing", "typography", "colors", "border", "effects"];
}

export { ALL_FIELDS as STYLE_FIELD_CATALOG, LAYOUT_FIELDS, SIZE_FIELDS, FLEX_FIELDS, TYPOGRAPHY_FIELDS, BORDER_FIELDS, EFFECT_FIELDS, COLOR_FIELDS };
