/**
 * @fileoverview Component canvas düzenleme yardımcıları
 * @module component/component-edit
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { getElementId, type FoundElement } from "../editor/element-tree";

export function getComponentOrThrow(
  project: ProjectSchema,
  componentId: ID,
): Component {
  const component = project.components?.find((entry) => entry.id === componentId);
  if (!component) {
    throw new Error(`Component bulunamadı: ${componentId}`);
  }
  return component;
}

export function findElementInComponent(
  component: Component,
  elementId: string,
): FoundElement | null {
  const walk = (
    node: HTMLElementTypes,
    parentId?: ID,
    indexInParent = 0,
  ): FoundElement | null => {
    const nodeId = getElementId(node);
    if (nodeId === elementId) {
      return { element: node, parentId, indexInParent };
    }
    if (!node.children?.length) return null;
    for (let index = 0; index < node.children.length; index++) {
      const child = node.children[index]!;
      const found = walk(child, nodeId ?? parentId, index);
      if (found) return found;
    }
    return null;
  };

  return walk(component.element);
}

export function componentRootHasEditorIds(component: Component): boolean {
  return Boolean(getElementId(component.element));
}
