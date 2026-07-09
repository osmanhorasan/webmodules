/**
 * @fileoverview Canvas DOM'a viewport birleşik stillerini uygular
 * @module html/responsive-style-canvas
 */
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { resolveEffectiveStyle } from "./responsive-style.helpers";
import { STYLE_BREAKPOINTS_ATTR } from "./responsive-style.helpers";
import {
  mergeStyleBindsOnElement,
  type StyleBindResolveContext,
} from "./style-bind-runtime.helpers";

function readModelElementId(node: HTMLElementTypes): string | undefined {
  const attrs = (node.attributes ?? {}) as Record<string, unknown>;
  const id = attrs[BLOCK_ELEMENT_ATTR] ?? attrs["data-wm-element-id"];
  if (id === undefined || id === null || String(id).trim() === "") return undefined;
  return String(id);
}

function buildIdMap(
  nodes: readonly HTMLElementTypes[],
  map = new Map<string, HTMLElementTypes>(),
): Map<string, HTMLElementTypes> {
  for (const node of nodes) {
    const id = readModelElementId(node);
    if (id) map.set(id, node);
    if (node.children?.length) {
      buildIdMap(node.children, map);
    }
  }
  return map;
}

/** Render sonrası canvas DOM öğelerine effective inline style uygular */
export function applyEffectiveStylesToContainer(
  container: HTMLElement,
  content: readonly HTMLElementTypes[],
  viewport: CanvasViewportPreset,
  bindCtx?: StyleBindResolveContext,
): void {
  const modelById = buildIdMap(content);
  if (modelById.size === 0) return;

  const domNodes = container.querySelectorAll(`[${BLOCK_ELEMENT_ATTR}]`);

  for (const domNode of Array.from(domNodes)) {
    if (domNode.nodeType !== 1) continue;
    const element = domNode as HTMLElement;
    const id = element.getAttribute(BLOCK_ELEMENT_ATTR)?.trim();
    if (!id) continue;

    const model = modelById.get(id);
    if (!model) continue;

    const effective = bindCtx
      ? mergeStyleBindsOnElement(model, viewport, bindCtx)
      : resolveEffectiveStyle(model, viewport);
    if (effective) {
      element.setAttribute("style", effective);
    } else {
      element.removeAttribute("style");
    }

    element.removeAttribute(STYLE_BREAKPOINTS_ATTR);
  }
}
