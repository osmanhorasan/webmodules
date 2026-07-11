/**
 * @fileoverview Layout yapısına editör seçim / sürükle-bırak kimlikleri ekler
 * @module layout/editor-id
 */
import type { ID } from "../../modules/common/index";
import type { Layout } from "../../modules/layout/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { ensureNodeEditorIds } from "../editor/editor-element-id.helpers";

export function ensureLayoutStructureEditorIds(
  structure: HTMLElementTypes,
  layoutId: ID,
): { structure: HTMLElementTypes; changed: boolean } {
  const rootId = `lyt-${layoutId}-root` as ID;
  const result = ensureNodeEditorIds(structure, rootId);
  return { structure: result.node, changed: result.changed };
}

export function normalizeProjectLayoutEditorIds(
  layouts: readonly Layout[] | undefined,
): { layouts: Layout[]; changed: boolean } {
  if (!layouts?.length) {
    return { layouts: [], changed: false };
  }

  let changed = false;
  const next = layouts.map((layout) => {
    const result = ensureLayoutStructureEditorIds(layout.structure, layout.id);
    if (!result.changed) return layout;
    changed = true;
    return { ...layout, structure: result.structure };
  });

  return { layouts: next, changed };
}
