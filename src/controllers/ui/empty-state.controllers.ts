/**
 * @fileoverview Paylaşılan boş durum UI bileşeni
 * @module ui/empty-state
 */
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const EMPTY_STATE_ROOT_CLASS = "wm-empty-state" as const;
export const EMPTY_STATE_CSS = `
.wm-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 1.5rem 1rem;
  text-align: center;
  color: var(--wm-color-text-muted);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: 1.5;
  min-height: 8rem;
}
.wm-empty-state-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--wm-color-primary) 10%, var(--wm-color-bg));
  color: var(--wm-color-primary);
  border: 1px solid color-mix(in srgb, var(--wm-color-primary) 18%, transparent);
}
.wm-empty-state-icon svg {
  width: 1.25rem;
  height: 1.25rem;
}
.wm-empty-state-title {
  margin: 0;
  font-family: var(--wm-font-heading);
  font-size: var(--wm-font-size);
  font-weight: var(--wm-font-weight-bold);
  color: var(--wm-color-text);
}
.wm-empty-state-desc {
  margin: 0;
  max-width: 18rem;
}
.wm-empty-state-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  justify-content: center;
  margin-top: 0.25rem;
}
.wm-empty-state-btn {
  border: 1px solid var(--wm-color-border);
  background: var(--wm-color-bg);
  color: var(--wm-color-text);
  border-radius: var(--wm-radius-md, 6px);
  padding: 0.375rem 0.625rem;
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  font-weight: var(--wm-font-weight-bold);
  cursor: pointer;
  transition: border-color 120ms ease, color 120ms ease;
}
.wm-empty-state-btn:hover {
  border-color: var(--wm-color-primary);
  color: var(--wm-color-primary);
}
.wm-empty-state-btn-primary {
  border-color: color-mix(in srgb, var(--wm-color-primary) 35%, transparent);
  background: color-mix(in srgb, var(--wm-color-primary) 10%, var(--wm-color-bg));
  color: var(--wm-color-primary);
}
.wm-canvas-empty-overlay {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--wm-color-bg) 72%, transparent);
}
.wm-canvas-empty-overlay .wm-empty-state {
  pointer-events: auto;
  max-width: 22rem;
}
.wm-inspector-empty-root {
  flex: 1 1 0;
  display: flex;
  min-height: 12rem;
}
` as const;

export interface EmptyStateAction {
  readonly label: string;
  readonly primary?: boolean;
  readonly onClick: () => void;
}

export interface EmptyStateOptions {
  readonly icon?: string;
  readonly title: string;
  readonly description?: string;
  readonly actions?: readonly EmptyStateAction[];
}

const DEFAULT_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 12h8M12 8v8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;

export namespace EmptyStateController {
  export function mount(
    container: HTMLElement,
    options: EmptyStateOptions,
  ): HTMLElement {
    const doc = container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const root = doc.createElement("div");
    root.className = EMPTY_STATE_ROOT_CLASS;

    const iconWrap = doc.createElement("div");
    iconWrap.className = "wm-empty-state-icon";
    iconWrap.innerHTML = options.icon ?? DEFAULT_ICON;

    const title = doc.createElement("p");
    title.className = "wm-empty-state-title";
    title.textContent = options.title;

    root.append(iconWrap, title);

    if (options.description) {
      const desc = doc.createElement("p");
      desc.className = "wm-empty-state-desc";
      desc.textContent = options.description;
      root.appendChild(desc);
    }

    if (options.actions?.length) {
      const actions = doc.createElement("div");
      actions.className = "wm-empty-state-actions";
      for (const action of options.actions) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = action.primary
          ? "wm-empty-state-btn wm-empty-state-btn-primary"
          : "wm-empty-state-btn";
        btn.textContent = action.label;
        btn.addEventListener("click", action.onClick);
        actions.appendChild(btn);
      }
      root.appendChild(actions);
    }

    container.appendChild(root);
    return root;
  }
}
