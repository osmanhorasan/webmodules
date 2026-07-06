/**
 * @fileoverview Canvas'a eklenebilir varsayılan sütun düzeni blokları (Flexbox)
 * @module block/layout-column
 */
import type { BlockDefinition } from "../../modules/block/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { HTMLElementControllers } from "../html/index";

const ROW_STYLE =
  "display:flex;flex-wrap:wrap;gap:1rem;width:100%;box-sizing:border-box";

function colStyle(flexGrow: number): string {
  return `flex:${flexGrow} 1 0;min-width:0;min-height:4rem;box-sizing:border-box`;
}

function createFlexCol(flexGrow: number): HTMLElementTypes {
  return HTMLElementControllers.create("div", {
    attributes: {
      class: "wm-col",
      style: colStyle(flexGrow),
    } as Record<string, unknown>,
    children: [],
  });
}

function createColumnLayout(ratios: readonly number[]): HTMLElementTypes {
  if (ratios.length === 1) {
    return HTMLElementControllers.create("div", {
      attributes: {
        class: "wm-row",
        style: `${ROW_STYLE};min-height:4rem`,
      } as Record<string, unknown>,
      children: [],
    });
  }

  return HTMLElementControllers.create("div", {
    attributes: {
      class: "wm-row",
      style: ROW_STYLE,
    } as Record<string, unknown>,
    children: ratios.map((ratio) => createFlexCol(ratio)) as unknown as readonly HTMLElement[],
  });
}

function columnBlock(
  id: string,
  label: string,
  ratios: readonly number[],
  paletteOrder: number,
  description?: string,
): BlockDefinition {
  return {
    id,
    sourceType: "html",
    label,
    category: "layout",
    paletteOrder,
    palettePreview: ratios,
    description,
    htmlTemplate: createColumnLayout(ratios),
  };
}

export const LAYOUT_COLUMN_BLOCK_DEFINITIONS: readonly BlockDefinition[] = [
  columnBlock("block-col-1", "1 Sütun", [1], 0, "Tek sütunlu tam genişlik alan"),
  columnBlock("block-col-2-50-50", "2 Sütun 50/50", [1, 1], 1, "İki eşit sütun"),
  columnBlock("block-col-2-25-75", "2 Sütun 25/75", [1, 3], 2, "Dar + geniş sütun"),
  columnBlock("block-col-2-75-25", "2 Sütun 75/25", [3, 1], 3, "Geniş + dar sütun"),
  columnBlock("block-col-3", "3 Sütun", [1, 1, 1], 4, "Üç eşit sütun"),
  columnBlock("block-col-3-50-25-25", "3 Sütun 50/25/25", [2, 1, 1], 5, "Geniş + iki dar sütun"),
  columnBlock("block-col-3-25-50-25", "3 Sütun 25/50/25", [1, 2, 1], 6, "Orta geniş sütun"),
  columnBlock("block-col-3-25-25-50", "3 Sütun 25/25/50", [1, 1, 2], 7, "İki dar + geniş sütun"),
  columnBlock("block-col-4", "4 Sütun", [1, 1, 1, 1], 8, "Dört eşit sütun"),
  columnBlock("block-col-5", "5 Sütun", [1, 1, 1, 1, 1], 9, "Beş eşit sütun"),
];
