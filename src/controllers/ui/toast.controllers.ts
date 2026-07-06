/**
 * @fileoverview Global toast bildirimleri
 * @module ui/toast
 */
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export type ToastVariant = "success" | "error" | "info";

export const TOAST_HOST_CLASS = "wm-toast-host" as const;
export const TOAST_CSS = `
.wm-toast-host {
  position: fixed;
  bottom: 1rem;
  right: 1rem;
  z-index: 100000;
  display: flex;
  flex-direction: column-reverse;
  gap: 0.5rem;
  max-width: min(22rem, calc(100vw - 2rem));
  pointer-events: none;
}
.wm-toast {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border-radius: var(--wm-radius-md, 8px);
  border: 1px solid var(--wm-color-border);
  background: var(--wm-color-bg);
  color: var(--wm-color-text);
  font-family: var(--wm-font-body);
  font-size: var(--wm-font-size-sm);
  line-height: 1.4;
  box-shadow: 0 8px 24px color-mix(in srgb, var(--wm-color-text) 12%, transparent);
  animation: wm-toast-in 180ms ease;
}
.wm-toast-success {
  border-color: color-mix(in srgb, var(--wm-color-success, #16a34a) 35%, transparent);
}
.wm-toast-error {
  border-color: color-mix(in srgb, var(--wm-color-error) 35%, transparent);
}
.wm-toast-info {
  border-color: color-mix(in srgb, var(--wm-color-primary) 35%, transparent);
}
.wm-toast-message {
  flex: 1 1 0;
  min-width: 0;
  margin: 0;
}
.wm-toast-close {
  flex-shrink: 0;
  border: none;
  background: transparent;
  color: var(--wm-color-text-muted);
  cursor: pointer;
  padding: 0;
  line-height: 1;
  font-size: 1rem;
}
@keyframes wm-toast-in {
  from { opacity: 0; transform: translateY(0.5rem); }
  to { opacity: 1; transform: translateY(0); }
}
` as const;

export interface ToastOptions {
  readonly variant?: ToastVariant;
  readonly durationMs?: number;
}

let host: HTMLElement | undefined;

function ensureHost(doc: Document): HTMLElement {
  if (host && host.isConnected) return host;
  ensureWebmodulesStyles(doc);
  host = doc.createElement("div");
  host.className = TOAST_HOST_CLASS;
  host.setAttribute("role", "status");
  host.setAttribute("aria-live", "polite");
  doc.body.appendChild(host);
  return host;
}

export namespace ToastController {
  export function show(
    doc: Document,
    message: string,
    options: ToastOptions = {},
  ): void {
    const variant = options.variant ?? "info";
    const durationMs = options.durationMs ?? (variant === "error" ? 6000 : 3500);
    const container = ensureHost(doc);

    const toast = doc.createElement("div");
    toast.className = `wm-toast wm-toast-${variant}`;

    const text = doc.createElement("p");
    text.className = "wm-toast-message";
    text.textContent = message;

    const close = doc.createElement("button");
    close.type = "button";
    close.className = "wm-toast-close";
    close.setAttribute("aria-label", "Kapat");
    close.textContent = "×";

    const remove = () => toast.remove();
    close.addEventListener("click", remove);

    toast.append(text, close);
    container.appendChild(toast);

    window.setTimeout(remove, durationMs);
  }

  export function success(doc: Document, message: string): void {
    show(doc, message, { variant: "success" });
  }

  export function error(doc: Document, message: string): void {
    show(doc, message, { variant: "error" });
  }

  export function info(doc: Document, message: string): void {
    show(doc, message, { variant: "info" });
  }

  export function destroy(): void {
    host?.remove();
    host = undefined;
  }
}
