/**
 * @fileoverview Sayfa ve layout'taki component örneklerini master şablonla senkronize eder
 * @module component/instance-sync
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type { Layout } from "../../modules/layout/index";
import type { Page } from "../../modules/page/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import {
  BLOCK_COMPONENT_ATTR,
  BLOCK_INSTANCE_ATTR,
} from "../../modules/block/index";
import { BlockControllers } from "../block/block.controllers";

export interface ComponentInstanceSyncResult {
  readonly pages: readonly Page[];
  readonly layouts: readonly Layout[];
  readonly syncedCount: number;
}

function isComponentInstanceRoot(
  node: HTMLElementTypes,
  componentId: ID,
): string | undefined {
  const attrs = node.attributes as Record<string, unknown> | undefined;
  if (!attrs) return undefined;

  const linkedId = attrs[BLOCK_COMPONENT_ATTR];
  const instanceId = attrs[BLOCK_INSTANCE_ATTR];
  if (String(linkedId ?? "") !== String(componentId)) return undefined;
  if (instanceId === undefined || instanceId === null || String(instanceId) === "") {
    return undefined;
  }

  return String(instanceId);
}

export function resyncComponentInstancesInNodes(
  nodes: readonly HTMLElementTypes[],
  componentId: ID,
  component: Component,
): { nodes: HTMLElementTypes[]; count: number } {
  let count = 0;
  const definition = BlockControllers.fromComponent(component);

  const mapNode = (node: HTMLElementTypes): HTMLElementTypes => {
    const instanceId = isComponentInstanceRoot(node, componentId);

    if (instanceId) {
      count += 1;
      return BlockControllers.instantiate(definition, component, {
        instanceId: instanceId as ID,
      }).element;
    }

    if (node.children?.length) {
      return {
        ...node,
        children: node.children.map(mapNode),
      };
    }

    return node;
  };

  return {
    nodes: nodes.map(mapNode),
    count,
  };
}

export function syncComponentInstancesInProject(
  pages: readonly Page[] | undefined,
  layouts: readonly Layout[] | undefined,
  componentId: ID,
  component: Component,
): ComponentInstanceSyncResult {
  let syncedCount = 0;

  const nextPages = (pages ?? []).map((page) => {
    const source = page.content ?? [];
    const { nodes, count } = resyncComponentInstancesInNodes(source, componentId, component);
    if (count === 0) return page;
    syncedCount += count;
    return { ...page, content: nodes };
  });

  const nextLayouts = (layouts ?? []).map((layout) => {
    const { nodes, count } = resyncComponentInstancesInNodes(
      [layout.structure],
      componentId,
      component,
    );
    if (count === 0) return layout;
    syncedCount += count;
    return { ...layout, structure: nodes[0]! };
  });

  return {
    pages: nextPages,
    layouts: nextLayouts,
    syncedCount,
  };
}
