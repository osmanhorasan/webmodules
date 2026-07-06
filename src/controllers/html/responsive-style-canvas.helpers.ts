/**
 * @fileoverview Canvas DOM'a viewport birleşik stillerini uygular
 * @module html/responsive-style-canvas
 */
import { BLOCK_ELEMENT_ATTR } from "../../modules/block/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { CanvasViewportPreset } from "../canvas/canvas-viewport.controllers";
import { resolveEffectiveStyle } from "./responsive-style.helpers";
import { STYLE_BREAKPOINTS_ATTR } from "./responsive-style.helpers";

function buildIdMap(
  nodes: readonly HTMLElementTypes[],
  map = new Map<string, HTMLElementTypes>(),
): Map<string, HTMLElementTypes> {
  for (const node of nodes) {
    const attrs = (node.attributes ?? {}) as Record<string, unknown>;
    const id = attrs[BLOCK_ELEMENT_ATTR] ?? attrs["data-wm-element-id"];
    if (id !== undefined && id !== null) {
      map.set(String(id), node);
    }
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
): void {
  const modelById = buildIdMap(content);
  const domNodes = container.querySelectorAll(`[${BLOCK_ELEMENT_ATTR}]`);

  for (const domNode of domNodes) {
    if (!(domNode instanceof HTMLElement)) continue;
    const id = domNode.getAttribute(BLOCK_ELEMENT_ATTR);
    if (!id) continue;

    const model = modelById.get(id);
    if (!model) continue;

    const effective = resolveEffectiveStyle(model, viewport);
    if (effective) {
      domNode.setAttribute("style", effective);
    } else {
      domNode.removeAttribute("style");
    }

    domNode.removeAttribute(STYLE_BREAKPOINTS_ATTR);
  }
}
