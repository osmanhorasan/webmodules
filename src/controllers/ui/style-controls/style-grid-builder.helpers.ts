/**
 * @fileoverview grid-template-columns görsel builder
 * @module ui/style-controls/grid-builder
 */
import { createStyleFieldHeader } from "./style-field-header.helpers";
import { getStyleFieldLabel } from "../../panel/style-panel-i18n.helpers";
import type { StyleFieldDef } from "../../html/element-style.controllers";
import type { StyleEditPreset } from "../../html/responsive-style.helpers";
import type { HTMLElementTypes } from "../../../modules/html/index";
import { isFieldInherited, isFieldModified } from "./style-field-state.helpers";

export interface GridColumnSpec {
  readonly size: string;
  readonly unit: "fr" | "px" | "auto";
}

export function parseGridTemplateColumns(value: string): GridColumnSpec[] {
  const trimmed = value.trim();
  if (!trimmed) return [{ size: "1", unit: "fr" }, { size: "1", unit: "fr" }];

  const parts = trimmed.split(/\s+/).filter(Boolean);
  return parts.map((part) => {
    if (part === "auto") return { size: "", unit: "auto" as const };
    const fr = part.match(/^([\d.]+)fr$/);
    if (fr) return { size: fr[1] ?? "1", unit: "fr" as const };
    const px = part.match(/^([\d.]+)px$/);
    if (px) return { size: px[1] ?? "100", unit: "px" as const };
    return { size: part, unit: "fr" as const };
  });
}

export function stringifyGridTemplateColumns(columns: readonly GridColumnSpec[]): string {
  return columns
    .map((col) => {
      if (col.unit === "auto") return "auto";
      if (col.unit === "px") return `${col.size || "0"}px`;
      return `${col.size || "1"}fr`;
    })
    .join(" ");
}

export const parseGridTemplateRows = parseGridTemplateColumns;
export const stringifyGridTemplateRows = stringifyGridTemplateColumns;

export interface MountGridBuilderOptions {
  readonly doc: Document;
  readonly element: HTMLElementTypes;
  readonly field: StyleFieldDef;
  readonly editPreset: StyleEditPreset;
  readonly value: string;
  readonly onChange: (value: string | undefined) => void;
  readonly onReset: () => void;
  readonly onBind?: () => void;
  readonly addTrackLabel?: string;
  readonly tracksClassName?: string;
}

export function mountGridBuilder(
  options: MountGridBuilderOptions,
): { root: HTMLElement; refresh(el: HTMLElementTypes, value: string, preset: StyleEditPreset): void } {
  const { doc, field } = options;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block wm-sp-grid-builder";

  const header = createStyleFieldHeader({
    doc,
    label: getStyleFieldLabel(field.cssProp),
    modified: isFieldModified(options.element, options.editPreset, field),
    inherited: isFieldInherited(options.element, options.editPreset, field),
    onReset: options.onReset,
    onBind: options.onBind,
  });

  let columns = parseGridTemplateColumns(options.value);

  const columnsWrap = doc.createElement("div");
  columnsWrap.className = options.tracksClassName ?? "wm-sp-grid-columns";

  const preview = doc.createElement("div");
  preview.className = "wm-sp-grid-preview";

  const actions = doc.createElement("div");
  actions.className = "wm-sp-grid-actions";

  const addBtn = doc.createElement("button");
  addBtn.type = "button";
  addBtn.className = "wm-sp-grid-add";
  addBtn.textContent = options.addTrackLabel ?? "+ Sütun";

  const emit = () => {
    const next = stringifyGridTemplateColumns(columns);
    options.onChange(next === "" ? undefined : next);
    header.setModified(next !== "");
    header.setInherited(false);
  };

  const renderColumns = () => {
    columnsWrap.replaceChildren();
    preview.replaceChildren();

    columns.forEach((col, index) => {
      const row = doc.createElement("div");
      row.className = "wm-sp-grid-col-row";

      const sizeInput = doc.createElement("input");
      sizeInput.type = "text";
      sizeInput.className = "wm-sp-input wm-gs-input wm-sp-grid-size";
      sizeInput.value = col.size;
      sizeInput.placeholder = col.unit === "auto" ? "auto" : "1";
      sizeInput.disabled = col.unit === "auto";

      const unitSelect = doc.createElement("select");
      unitSelect.className = "wm-sp-select wm-gs-select wm-sp-grid-unit";
      for (const unit of ["fr", "px", "auto"] as const) {
        const opt = doc.createElement("option");
        opt.value = unit;
        opt.textContent = unit;
        unitSelect.appendChild(opt);
      }
      unitSelect.value = col.unit;

      const removeBtn = doc.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "wm-sp-grid-remove";
      removeBtn.textContent = "×";
      removeBtn.disabled = columns.length <= 1;

      sizeInput.addEventListener("change", () => {
        columns = columns.map((c, i) =>
          i === index ? { ...c, size: sizeInput.value.trim() } : c,
        );
        emit();
        renderColumns();
      });

      unitSelect.addEventListener("change", () => {
        const unit = unitSelect.value as GridColumnSpec["unit"];
        columns = columns.map((c, i) =>
          i === index ? { size: unit === "auto" ? "" : c.size || "1", unit } : c,
        );
        emit();
        renderColumns();
      });

      removeBtn.addEventListener("click", () => {
        if (columns.length <= 1) return;
        columns = columns.filter((_, i) => i !== index);
        emit();
        renderColumns();
      });

      row.append(sizeInput, unitSelect, removeBtn);
      columnsWrap.appendChild(row);

      const bar = doc.createElement("div");
      bar.className = "wm-sp-grid-preview-col";
      bar.title = stringifyGridTemplateColumns([col]);
      preview.appendChild(bar);
    });
  };

  addBtn.addEventListener("click", () => {
    columns = [...columns, { size: "1", unit: "fr" }];
    emit();
    renderColumns();
  });

  actions.appendChild(addBtn);
  renderColumns();
  root.append(header.root, preview, columnsWrap, actions);

  return {
    root,
    refresh(el, value, preset) {
      columns = parseGridTemplateColumns(value);
      renderColumns();
      const modified = isFieldModified(el, preset, field);
      header.setModified(modified);
      header.setInherited(!modified && isFieldInherited(el, preset, field));
    },
  };
}
