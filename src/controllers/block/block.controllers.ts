/**
 * @fileoverview Block registry, instantiate ve library oluşturma
 * @module block/controllers
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type { ElementCategory } from "../../modules/element/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type {
  BlockDefinition,
  BlockInsertOptions,
  BlockInstance,
  BlockLibrary,
  BlockManagerBlockInput,
} from "../../modules/block/index";
import {
  BLOCK_COMPONENT_ATTR,
  BLOCK_DROPPABLE_ATTR,
  BLOCK_EDITOR_CLASS,
  BLOCK_ELEMENT_ATTR,
  BLOCK_INSTANCE_ATTR,
} from "../../modules/block/index";
import { COMPONENT_API_ENDPOINT_ATTR } from "../component/component-bind.helpers";
import type {
  ValidationError,
  ValidationResult,
} from "../../modules/validation/index";
import { HTMLElementControllers } from "../html/index";
import { BUILTIN_BLOCK_DEFINITIONS } from "./builtin-blocks";

const CONTAINER_TAGS = new Set([
  "div",
  "section",
  "form",
  "nav",
  "header",
  "footer",
  "article",
  "main",
  "aside",
]);

const CATEGORY_ORDER: readonly ElementCategory[] = [
  "layout",
  "content",
  "form",
  "media",
  "navigation",
  "ui",
  "utility",
  "custom",
];

function sortDefinitions(
  definitions: readonly BlockDefinition[],
): BlockDefinition[] {
  return [...definitions].sort((a, b) => {
    const orderA = a.paletteOrder ?? 999;
    const orderB = b.paletteOrder ?? 999;
    if (orderA !== orderB) return orderA - orderB;
    return a.label.localeCompare(b.label);
  });
}

function mergeClass(existing: unknown, extra: string): string {
  const current = typeof existing === "string" ? existing : "";
  return current.includes(extra) ? current : `${current} ${extra}`.trim();
}

function assignElementIds(
  element: HTMLElementTypes,
  elementId: ID,
  isRoot: boolean,
  componentId?: ID,
): HTMLElementTypes {
  const tag = String(element.tag);
  const isContainer = CONTAINER_TAGS.has(tag);
  const attributes = {
    ...(element.attributes ?? {}),
    [BLOCK_ELEMENT_ATTR]: elementId,
    class: mergeClass(element.attributes?.class, BLOCK_EDITOR_CLASS),
    ...(isContainer ? { [BLOCK_DROPPABLE_ATTR]: "true" } : {}),
    ...(isRoot
      ? {
          [BLOCK_INSTANCE_ATTR]: elementId,
          ...(componentId ? { [BLOCK_COMPONENT_ATTR]: componentId } : {}),
        }
      : {}),
  };

  const children = element.children?.map((child, index) =>
    assignElementIds(child, `${elementId}-${index}`, false, componentId),
  );

  return {
    ...element,
    attributes,
    ...(children ? { children } : {}),
  };
}

export namespace BlockControllers {
  export function fromComponent(component: Component): BlockDefinition {
    return {
      id: `block-${component.id}`,
      sourceType: "component",
      componentId: component.id,
      label: component.metadata.label ?? component.name,
      category: component.category,
      icon: component.metadata.icon,
      paletteOrder: (component.metadata as { paletteOrder?: number }).paletteOrder,
      enabled: component.metadata.draggable !== false,
      description: component.metadata.description,
      ...(component.extensionId
        ? { extensionId: component.extensionId }
        : {}),
    };
  }

  export function fromHtml(
    id: ID,
    label: string,
    element: HTMLElementTypes,
    category: ElementCategory,
    options?: Partial<Omit<BlockDefinition, "id" | "sourceType" | "label" | "htmlTemplate" | "category">>,
  ): BlockDefinition {
    return {
      id,
      sourceType: "html",
      label,
      category,
      htmlTemplate: element,
      enabled: true,
      ...options,
    };
  }

  export function fromBlockInput(input: BlockManagerBlockInput): BlockDefinition {
    return fromHtml(input.id, input.label, input.content, input.category, {
      icon: input.icon,
      paletteOrder: input.paletteOrder,
      enabled: input.enabled,
      description: input.description,
      ...(input.extensionId ? { extensionId: input.extensionId } : {}),
    });
  }

  export function validate(definition: BlockDefinition): ValidationResult {
    const errors: ValidationError[] = [];

    if (!definition.id) {
      errors.push({ field: "id", message: "Block ID is required", code: "REQUIRED" });
    }
    if (!definition.label) {
      errors.push({ field: "label", message: "Block label is required", code: "REQUIRED" });
    }

    if (definition.sourceType === "component") {
      if (!definition.componentId) {
        errors.push({
          field: "componentId",
          message: "Component ID is required for component blocks",
          code: "REQUIRED",
        });
      }
    } else if (!definition.htmlTemplate || !HTMLElementControllers.validate(definition.htmlTemplate)) {
      errors.push({
        field: "htmlTemplate",
        message: "Valid HTML template is required for html blocks",
        code: "REQUIRED",
      });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function buildLibrary(
    components: readonly Component[] = [],
    builtins: readonly BlockDefinition[] = BUILTIN_BLOCK_DEFINITIONS,
    includeBuiltins = true,
    externalBlocks: readonly BlockDefinition[] = [],
  ): BlockLibrary {
    const byId = new Map<ID, BlockDefinition>();

    if (includeBuiltins) {
      for (const def of builtins) {
        byId.set(def.id, def);
      }
    }

    for (const def of components.map(fromComponent)) {
      if (def.enabled !== false) {
        byId.set(def.id, def);
      }
    }

    for (const def of externalBlocks) {
      if (def.enabled !== false) {
        byId.set(def.id, def);
      }
    }

    const allDefinitions = [...byId.values()];

    const library: Partial<Record<ElementCategory, BlockDefinition[]>> = {};

    for (const definition of allDefinitions) {
      const list = library[definition.category] ?? [];
      list.push(definition);
      library[definition.category] = list;
    }

    for (const category of Object.keys(library) as ElementCategory[]) {
      library[category] = sortDefinitions(library[category] ?? []);
    }

    return library;
  }

  export function getDefinitions(library: BlockLibrary): BlockDefinition[] {
    const definitions: BlockDefinition[] = [];

    for (const category of CATEGORY_ORDER) {
      const items = library[category];
      if (items?.length) {
        definitions.push(...items);
      }
    }

    for (const category of Object.keys(library) as ElementCategory[]) {
      if (CATEGORY_ORDER.includes(category)) continue;
      definitions.push(...(library[category] ?? []));
    }

    return definitions;
  }

  export function findDefinition(
    library: BlockLibrary,
    blockId: ID,
  ): BlockDefinition | undefined {
    return getDefinitions(library).find((def) => def.id === blockId);
  }

  export function instantiate(
    definition: BlockDefinition,
    component?: Component,
    options: BlockInsertOptions = {},
  ): BlockInstance {
    const validation = validate(definition);
    if (!validation.valid) {
      throw new Error(validation.errors[0]?.message ?? "Invalid block definition");
    }

    const instanceId = options.instanceId ?? `inst-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let template: HTMLElementTypes;

    if (definition.sourceType === "component") {
      if (!component) {
        throw new Error(`Component bulunamadı: ${definition.componentId}`);
      }
      template = component.element;
    } else {
      template = definition.htmlTemplate!;
    }

    const element = assignElementIds(
      HTMLElementControllers.clone(template),
      instanceId,
      true,
      definition.componentId,
    );

    if (component?.dataSource?.endpointId) {
      const attributes = {
        ...(element.attributes as Record<string, unknown> | undefined),
        [COMPONENT_API_ENDPOINT_ATTR]: String(component.dataSource.endpointId),
      };
      return {
        instanceId,
        componentId: definition.componentId ?? definition.id,
        blockId: definition.id,
        element: {
          ...element,
          attributes: attributes as HTMLElementTypes["attributes"],
        },
        props: options.props,
      };
    }

    return {
      instanceId,
      componentId: definition.componentId ?? definition.id,
      blockId: definition.id,
      element,
      props: options.props,
    };
  }

  export function getBuiltinDefinitions(): readonly BlockDefinition[] {
    return BUILTIN_BLOCK_DEFINITIONS;
  }

  /** Component / şablon ağacını canvas düzenlemesi için editör metadata ile hazırlar */
  export function prepareElementForEditor(
    element: HTMLElementTypes,
    rootId: ID,
    componentId?: ID,
  ): HTMLElementTypes {
    return assignElementIds(
      HTMLElementControllers.clone(element),
      rootId,
      true,
      componentId,
    );
  }
}
