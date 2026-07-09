/**
 * @fileoverview Stil alanı başlığı (label + modified dot + reset)
 * @module ui/style-controls/field-header
 */
import { ICON_RESET } from "./style-control-icons";
import { getMessages } from "../../../i18n";

function modifiedVisible(dot: HTMLElement): boolean {
  return !dot.hidden;
}

export interface StyleFieldHeaderOptions {
  readonly doc: Document;
  readonly label: string;
  readonly modified?: boolean;
  readonly inherited?: boolean;
  readonly bound?: boolean;
  readonly onReset?: () => void;
  readonly onBind?: () => void;
}

export interface StyleFieldHeaderResult {
  readonly root: HTMLElement;
  setModified(modified: boolean): void;
  setInherited(inherited: boolean): void;
  setBound(bound: boolean): void;
}

export function createStyleFieldHeader(
  options: StyleFieldHeaderOptions,
): StyleFieldHeaderResult {
  const { doc } = options;
  const m = getMessages().stylePanel;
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
  dot.title = m.modifiedField;

  const inheritBadge = doc.createElement("span");
  inheritBadge.className = "wm-sp-field-inherit";
  inheritBadge.hidden = !options.inherited;
  inheritBadge.textContent = "↳";
  inheritBadge.title = m.inheritedField;

  let resetBtn: HTMLButtonElement | undefined;
  let bindBtn: HTMLButtonElement | undefined;

  if (options.onReset) {
    resetBtn = doc.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "wm-sp-field-reset";
    resetBtn.title = m.resetField;
    resetBtn.setAttribute("aria-label", m.resetField);
    resetBtn.innerHTML = ICON_RESET;
    resetBtn.hidden = !options.modified;
    resetBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      options.onReset?.();
    });
  }

  if (options.onBind) {
    bindBtn = doc.createElement("button");
    bindBtn.type = "button";
    bindBtn.className = "wm-sp-field-bind";
    bindBtn.title = m.bindField;
    bindBtn.setAttribute("aria-label", m.bindField);
    bindBtn.textContent = "⧉";
    bindBtn.classList.toggle("is-active", Boolean(options.bound));
    bindBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      options.onBind?.();
    });
  }

  actions.append(dot, inheritBadge);
  if (bindBtn) actions.appendChild(bindBtn);
  if (resetBtn) actions.appendChild(resetBtn);

  root.append(labelEl, actions);

  return {
    root,
    setModified(modified: boolean) {
      dot.hidden = !modified;
      if (resetBtn) resetBtn.hidden = !modified;
      labelEl.classList.toggle("is-modified", modified);
      if (modified) {
        inheritBadge.hidden = true;
        labelEl.classList.remove("is-inherited");
      }
    },
    setInherited(inherited: boolean) {
      const showInherit = inherited && !modifiedVisible(dot);
      inheritBadge.hidden = !showInherit;
      labelEl.classList.toggle("is-inherited", showInherit);
    },
    setBound(bound: boolean) {
      if (bindBtn) bindBtn.classList.toggle("is-active", bound);
    },
  };
}
