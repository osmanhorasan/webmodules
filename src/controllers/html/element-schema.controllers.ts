/**
 * @fileoverview Element şemasından özellik formu alanları üretir
 * @module html/element-schema
 */
import {
  BLOCK_ELEMENT_ATTR,
} from "../../modules/block/index";
import {
  CONTENT_API_ENDPOINT_ATTR,
  CONTENT_API_FIELD_ATTR,
} from "../api/content-api-runtime.controllers";
import { CONTENT_API_SCHEMA_ATTR } from "../api/page-api-container.helpers";
import {
  BIND_FIELD_ATTR,
  BIND_MODE_ATTR,
  BIND_TARGET_ATTR,
  COMPONENT_API_ENDPOINT_ATTR,
} from "../component/component-bind.helpers";
import type { HTMLElementTypes } from "../../modules/html/html_element.types";
import type { ElementPropertyField } from "../../modules/html/element-schema.types";
import {
  getSchemaForTag,
  VOID_HTML_TAGS,
} from "../../modules/html/element-schema.registry";

const INTERNAL_ATTRS = new Set([
  BLOCK_ELEMENT_ATTR,
  "data-wm-block-instance",
  "data-wm-droppable",
  CONTENT_API_ENDPOINT_ATTR,
  CONTENT_API_FIELD_ATTR,
  CONTENT_API_SCHEMA_ATTR,
  COMPONENT_API_ENDPOINT_ATTR,
  BIND_MODE_ATTR,
  BIND_FIELD_ATTR,
  BIND_TARGET_ATTR,
]);

function getByPath(element: HTMLElementTypes, path: string): unknown {
  if (path === "tag") return element.tag;
  if (path === "content") return element.content ?? "";

  if (path.startsWith("attributes.")) {
    const key = path.slice("attributes.".length);
    const attrs = element.attributes as Record<string, unknown> | undefined;
    const value = attrs?.[key];
    if (key === "required" || key === "controls") {
      return value === true || value === "true" || value === "";
    }
    return value;
  }

  return undefined;
}

function schemaPaths(fields: readonly ElementPropertyField[]): Set<string> {
  return new Set(fields.map((field) => field.path));
}

export namespace ElementSchemaController {
  export function buildFieldsForElement(element: HTMLElementTypes): ElementPropertyField[] {
    const tag = String(element.tag).toLowerCase();
    const schema = getSchemaForTag(tag);
    const fields: ElementPropertyField[] = [...schema.fields];

    if (VOID_HTML_TAGS.has(tag)) {
      return fields.filter((field) => field.path !== "content");
    }

    const knownPaths = schemaPaths(fields);
    const attrs = element.attributes as Record<string, unknown> | undefined;

    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        const path = `attributes.${key}`;
        if (knownPaths.has(path) || INTERNAL_ATTRS.has(key)) continue;
        if (value === undefined || value === null) continue;

        fields.push({
          path,
          label: key,
          type: typeof value === "boolean" ? "boolean" : "string",
          section: "Özel",
        });
        knownPaths.add(path);
      }
    }

    return fields;
  }

  export function getValuesForElement(
    element: HTMLElementTypes,
    fields: readonly ElementPropertyField[],
  ): Record<string, unknown> {
    const values: Record<string, unknown> = {};
    for (const field of fields) {
      values[field.path] = getByPath(element, field.path);
    }
    return values;
  }

  export function buildPatchFromPath(
    path: string,
    value: unknown,
  ): Partial<HTMLElementTypes> {
    if (path === "content") {
      const text = value === undefined || value === null ? "" : String(value);
      return { content: text };
    }

    if (path === "tag") {
      return {};
    }

    if (path.startsWith("attributes.")) {
      const key = path.slice("attributes.".length);
      if (key === BLOCK_ELEMENT_ATTR) return {};

      if (value === undefined || value === "") {
        return {
          attributes: { [key]: undefined } as HTMLElementTypes["attributes"],
        };
      }

      if (key === "required" || key === "controls") {
        return {
          attributes: {
            [key]: Boolean(value),
          } as HTMLElementTypes["attributes"],
        };
      }

      return {
        attributes: {
          [key]: value,
        } as HTMLElementTypes["attributes"],
      };
    }

    return {};
  }

  export function mergeElementPatch(
    element: HTMLElementTypes,
    patch: Partial<HTMLElementTypes>,
  ): HTMLElementTypes {
    const nextAttributes = {
      ...(element.attributes as Record<string, unknown> | undefined),
      ...(patch.attributes as Record<string, unknown> | undefined),
    };

    for (const [key, val] of Object.entries(nextAttributes)) {
      if (val === undefined) {
        delete nextAttributes[key];
      }
    }

    return {
      ...element,
      ...patch,
      attributes: nextAttributes as HTMLElementTypes["attributes"],
      content: patch.content !== undefined ? patch.content : element.content,
    };
  }
}
