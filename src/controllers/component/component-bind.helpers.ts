/**
 * @fileoverview Component seviyesinde API veri bağlama yardımcıları
 * @module component/bind
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import {
  BLOCK_COMPONENT_ATTR,
  BLOCK_INSTANCE_ATTR,
} from "../../modules/block/index";
import { getElementId } from "../editor/element-tree";
import { readApiFieldValue } from "../api/api-field.helpers";
import {
  CONTENT_API_ENDPOINT_ATTR,
  CONTENT_API_FIELD_ATTR,
} from "../api/content-api-runtime.controllers";

export const COMPONENT_API_ENDPOINT_ATTR = "data-wm-component-api-endpoint" as const;
export const BIND_MODE_ATTR = "data-wm-bind-mode" as const;
export const BIND_FIELD_ATTR = "data-wm-bind-field" as const;
export const BIND_TARGET_ATTR = "data-wm-bind-target" as const;
export const LIST_TEMPLATE_ATTR = "data-wm-list-template" as const;
export const LIST_CLONE_ATTR = "data-wm-list-clone" as const;

export type BindTarget = "content" | "src" | "href";

export interface ComponentBindingContext {
  readonly componentId: ID;
  readonly component: Component;
  readonly endpointId?: ID;
  readonly fieldPaths: readonly string[];
  readonly isRoot: boolean;
}

export function defaultBindTargetForTag(tag: string): BindTarget {
  const normalized = tag.toLowerCase();
  if (normalized === "img" || normalized === "video" || normalized === "audio") {
    return "src";
  }
  if (normalized === "a" || normalized === "link") {
    return "href";
  }
  return "content";
}

export function resolveBindTarget(element: HTMLElementTypes): BindTarget {
  const attrs = element.attributes as Record<string, unknown> | undefined;
  const raw = attrs?.[BIND_TARGET_ATTR];
  if (raw === "src" || raw === "href" || raw === "content") return raw;
  return defaultBindTargetForTag(String(element.tag));
}

export function isComponentInstanceRoot(element: HTMLElementTypes): boolean {
  const attrs = element.attributes as Record<string, unknown> | undefined;
  return Boolean(attrs?.[BLOCK_INSTANCE_ATTR] && attrs?.[BLOCK_COMPONENT_ATTR]);
}

export function getComponentIdFromRoot(element: HTMLElementTypes): ID | undefined {
  const attrs = element.attributes as Record<string, unknown> | undefined;
  const value = attrs?.[BLOCK_COMPONENT_ATTR];
  return value ? (String(value) as ID) : undefined;
}

export function componentInstanceUsesDataSource(
  project: ProjectSchema,
  node: HTMLElementTypes,
): boolean {
  if (!isComponentInstanceRoot(node)) return false;
  const componentId = getComponentIdFromRoot(node);
  if (!componentId) return false;
  const component = project.components?.find((entry) => entry.id === componentId);
  return Boolean(component?.dataSource?.endpointId);
}

/** Bileşen dataSource varsa sayfa seviyesi API çözümlemesini atla */
export function shouldDeferPageApiToComponentDataSource(
  project: ProjectSchema,
  insideComponentDataSourceSubtree: boolean,
  node: HTMLElementTypes,
): boolean {
  if (componentInstanceUsesDataSource(project, node)) return true;
  return insideComponentDataSourceSubtree;
}

export function findComponentDataSourceEndpointId(
  project: ProjectSchema,
  componentId: string,
): ID | undefined {
  const component = project.components?.find((entry) => String(entry.id) === componentId);
  return component?.dataSource?.endpointId;
}

export function findComponentRootForElement(
  content: readonly HTMLElementTypes[],
  elementId: string,
): HTMLElementTypes | null {
  let matchedRoot: HTMLElementTypes | null = null;

  const walk = (nodes: readonly HTMLElementTypes[]): boolean => {
    for (const node of nodes) {
      const nodeId = getElementId(node);
      const isRoot = isComponentInstanceRoot(node);
      const nextRoot = isRoot ? node : matchedRoot;

      if (nodeId === elementId) {
        matchedRoot = nextRoot;
        return true;
      }

      if (node.children?.length) {
        const previousRoot = matchedRoot;
        if (isRoot) matchedRoot = node;
        if (walk(node.children)) return true;
        matchedRoot = previousRoot;
      }
    }
    return false;
  };

  walk(content);
  return matchedRoot;
}

export function resolveComponentBindingContext(
  project: ProjectSchema,
  content: readonly HTMLElementTypes[],
  element: HTMLElementTypes,
  elementId: string,
  componentEditId?: ID,
): ComponentBindingContext | null {
  if (componentEditId) {
    const component = project.components?.find((entry) => entry.id === componentEditId);
    if (!component) return null;
    const rootId = getElementId(component.element);
    return {
      componentId: componentEditId,
      component,
      endpointId: component.dataSource?.endpointId,
      fieldPaths: component.dataSource?.fieldPaths ?? [],
      isRoot: rootId === elementId || isComponentInstanceRoot(element),
    };
  }

  const root = findComponentRootForElement(content, elementId);
  if (!root) return null;

  const componentId = getComponentIdFromRoot(root);
  if (!componentId) return null;

  const component = project.components?.find((entry) => entry.id === componentId);
  if (!component) return null;

  const attrs = root.attributes as Record<string, unknown> | undefined;
  const endpointFromAttr = attrs?.[COMPONENT_API_ENDPOINT_ATTR];

  return {
    componentId,
    component,
    endpointId:
      component.dataSource?.endpointId ??
      (endpointFromAttr ? (String(endpointFromAttr) as ID) : undefined),
    fieldPaths: component.dataSource?.fieldPaths ?? [],
    isRoot: getElementId(root) === elementId,
  };
}

export function applyBindingToElement(
  element: HTMLElementTypes,
  data: unknown,
): HTMLElementTypes {
  const attrs = (element.attributes ?? {}) as Record<string, unknown>;
  const mode = attrs[BIND_MODE_ATTR];
  const fieldPath = attrs[BIND_FIELD_ATTR];
  if (mode !== "api" || typeof fieldPath !== "string" || !fieldPath.trim()) {
    return element;
  }

  const value = readApiFieldValue(data, fieldPath.trim());
  const target = resolveBindTarget(element);
  const nextAttributes = { ...attrs } as Record<string, unknown>;
  delete nextAttributes[BIND_MODE_ATTR];
  delete nextAttributes[BIND_FIELD_ATTR];
  delete nextAttributes[BIND_TARGET_ATTR];

  if (target === "content") {
    return {
      ...element,
      attributes: nextAttributes as HTMLElementTypes["attributes"],
      content: value,
    };
  }

  return {
    ...element,
    attributes: {
      ...nextAttributes,
      [target]: value,
    } as HTMLElementTypes["attributes"],
  };
}

export async function applyComponentBindingsToTree(
  nodes: readonly HTMLElementTypes[],
  data: unknown,
): Promise<HTMLElementTypes[]> {
  const resolved: HTMLElementTypes[] = [];

  for (const node of nodes) {
    const attrs = (node.attributes ?? {}) as Record<string, unknown>;
    let nextNode = applyBindingToElement(node, data);
    if (
      attrs[BIND_MODE_ATTR] !== "api" &&
      looksLikeSerializedApiDump(nextNode.content)
    ) {
      nextNode = { ...nextNode, content: undefined };
    }
    if (node.children?.length) {
      nextNode = {
        ...nextNode,
        children: await applyComponentBindingsToTree(node.children, data),
      };
    }
    resolved.push(nextNode);
  }

  return resolved;
}

export function looksLikeSerializedApiDump(content: string | undefined | null): boolean {
  if (!content?.trim()) return false;
  const trimmed = content.trim();
  return trimmed.startsWith("[") || trimmed.startsWith("{");
}

export function stripLegacyElementApiBindings(
  element: HTMLElementTypes,
  isRoot = true,
): HTMLElementTypes {
  const attrs = { ...(element.attributes ?? {}) } as Record<string, unknown>;
  delete attrs[CONTENT_API_ENDPOINT_ATTR];
  delete attrs[CONTENT_API_FIELD_ATTR];
  delete attrs[COMPONENT_API_ENDPOINT_ATTR];

  let next: HTMLElementTypes = {
    ...element,
    attributes: Object.keys(attrs).length
      ? (attrs as HTMLElementTypes["attributes"])
      : undefined,
  };

  if (isRoot && looksLikeSerializedApiDump(element.content)) {
    next = { ...next, content: undefined };
  }

  if (element.children?.length) {
    next = {
      ...next,
      children: element.children.map((child) =>
        stripLegacyElementApiBindings(child, false),
      ),
    };
  }

  return next;
}
