/**
 * @fileoverview Sayfa elementlerinde konteyner API bağlama bağlamı
 * @module api/page-container
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { getElementId } from "../editor/element-tree";
import {
  CONTENT_API_ENDPOINT_ATTR,
  CONTENT_API_FIELD_ATTR,
} from "./content-api-runtime.controllers";
import { sanitizeFieldPathsForItemBinding } from "./api-schema.helpers";

export const CONTENT_API_SCHEMA_ATTR = "data-wm-api-schema" as const;

export interface PageApiContainerContext {
  readonly containerElementId: string;
  readonly containerElement: HTMLElementTypes;
  readonly endpointId: ID;
  readonly fieldPaths: readonly string[];
  readonly isRoot: boolean;
}

export function isContentApiContainerAttrs(
  attrs: Record<string, unknown> | undefined,
): boolean {
  const endpointId = attrs?.[CONTENT_API_ENDPOINT_ATTR];
  const fieldPath = attrs?.[CONTENT_API_FIELD_ATTR];
  return (
    typeof endpointId === "string" &&
    endpointId.trim().length > 0 &&
    (fieldPath === undefined || fieldPath === null || String(fieldPath).trim() === "")
  );
}

export function parseSchemaFieldPaths(
  attrs: Record<string, unknown> | undefined,
): readonly string[] {
  const raw = attrs?.[CONTENT_API_SCHEMA_ATTR];
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const paths = parsed.filter((entry): entry is string => typeof entry === "string");
    return sanitizeFieldPathsForItemBinding(paths);
  } catch {
    return [];
  }
}

export function serializeSchemaFieldPaths(paths: readonly string[]): string {
  return JSON.stringify([...paths]);
}

export function findPageApiContainerContext(
  content: readonly HTMLElementTypes[],
  elementId: string,
): PageApiContainerContext | null {
  let matchedContainer: HTMLElementTypes | undefined;
  let matchedContainerId: string | undefined;

  const walk = (
    nodes: readonly HTMLElementTypes[],
    activeContainer: HTMLElementTypes | null,
    activeContainerId: string | undefined,
  ): boolean => {
    for (const node of nodes) {
      const nodeId = getElementId(node);
      const attrs = (node.attributes ?? {}) as Record<string, unknown>;
      const nextContainer = isContentApiContainerAttrs(attrs) ? node : activeContainer;
      const nextContainerId = isContentApiContainerAttrs(attrs)
        ? nodeId
        : activeContainerId;

      if (nodeId === elementId) {
        matchedContainer = nextContainer ?? undefined;
        matchedContainerId = nextContainerId;
        return true;
      }

      if (node.children?.length) {
        if (walk(node.children, nextContainer, nextContainerId)) return true;
      }
    }
    return false;
  };

  walk(content, null, undefined);
  if (!matchedContainer || !matchedContainerId) return null;

  const containerAttrs = (matchedContainer.attributes ?? {}) as Record<string, unknown>;
  const endpointId = containerAttrs[CONTENT_API_ENDPOINT_ATTR];
  if (typeof endpointId !== "string" || !endpointId.trim()) return null;

  return {
    containerElementId: matchedContainerId,
    containerElement: matchedContainer,
    endpointId: endpointId.trim() as ID,
    fieldPaths: parseSchemaFieldPaths(containerAttrs),
    isRoot: matchedContainerId === elementId,
  };
}
