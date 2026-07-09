/**
 * @fileoverview 2 sütunlu stil alanı grid'i
 * @module ui/style-controls/field-grid
 */

export interface StyleFieldGridOptions {
  readonly doc: Document;
  readonly columns?: 1 | 2;
}

export function createStyleFieldGrid(options: StyleFieldGridOptions): HTMLElement {
  const grid = options.doc.createElement("div");
  grid.className = "wm-sp-field-grid";
  if (options.columns === 1) {
    grid.classList.add("is-single");
  }
  return grid;
}

export function createStyleFieldCell(
  doc: Document,
  header: HTMLElement,
  control: HTMLElement,
): HTMLElement {
  const cell = doc.createElement("div");
  cell.className = "wm-sp-field-cell";
  cell.append(header, control);
  return cell;
}
