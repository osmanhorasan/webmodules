/**
 * @fileoverview Stil alanı başlığı (label + modified dot + reset)
 * @module ui/style-controls/field-header
 */
import { ICON_RESET } from "./style-control-icons";

export interface StyleFieldHeaderOptions {
  readonly doc: Document;
  readonly label: string;
  readonly modified?: boolean;
  readonly onReset?: () => void;
}

export interface StyleFieldHeaderResult {
  readonly root: HTMLElement;
  setModified(modified: boolean): void;
}

export function createStyleFieldHeader(
  options: StyleFieldHeaderOptions,
): StyleFieldHeaderResult {
  const { doc } = options;
  const root = doc.createElement("div");
  root.className = "wm-sp-field-header";

  const labelEl = doc.createElement("span");
  labelEl.className = "wm-sp-field-label";
  labelEl.textContent = options.label;

  const actions = doc.createElement("div");
  actions.className = "wm-sp-field-actions";

  const dot = doc.createElement("span");
  dot.className = "wm-sp-field-dot";
  dot.hidden = !options.modified;
  dot.title = "Bu katmanda özelleştirilmiş";

  let resetBtn: HTMLButtonElement | undefined;
  if (options.onReset) {
    resetBtn = doc.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "wm-sp-field-reset";
    resetBtn.title = "Sıfırla";
    resetBtn.setAttribute("aria-label", "Sıfırla");
    resetBtn.innerHTML = ICON_RESET;
    resetBtn.hidden = !options.modified;
    resetBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      options.onReset?.();
    });
    actions.append(dot, resetBtn);
  } else {
    actions.appendChild(dot);
  }

  root.append(labelEl, actions);

  return {
    root,
    setModified(modified: boolean) {
      dot.hidden = !modified;
      if (resetBtn) resetBtn.hidden = !modified;
      labelEl.classList.toggle("is-modified", modified);
    },
  };
}
