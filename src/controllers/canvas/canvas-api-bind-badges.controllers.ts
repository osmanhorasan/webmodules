/**
 * @fileoverview Canvas üzerinde API bağlama rozetleri (debug)
 * @module canvas/api-bind-badges
 */
import type Editor from "../editor/editor.controllers";
import { BIND_FIELD_ATTR, BIND_MODE_ATTR } from "../component/component-bind.helpers";
import { CONTENT_API_ENDPOINT_ATTR } from "../api/content-api-runtime.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export interface CanvasApiBindBadgesMountResult {
  refresh(): void;
  destroy(): void;
  setEnabled(enabled: boolean): void;
  isEnabled(): boolean;
}

export namespace CanvasApiBindBadgesController {
  export function mount(
    canvasHost: HTMLElement,
    editor: Editor,
  ): CanvasApiBindBadgesMountResult {
    const doc = canvasHost.ownerDocument;
    ensureWebmodulesStyles(doc);

    const layer = doc.createElement("div");
    layer.className = "wm-canvas-api-badge-layer";
    layer.hidden = true;
    layer.setAttribute("aria-hidden", "true");

    canvasHost.style.position = canvasHost.style.position || "relative";
    canvasHost.appendChild(layer);

    let enabled = false;

    const clear = () => {
      layer.replaceChildren();
    };

    const render = () => {
      clear();
      if (!enabled) {
        layer.hidden = true;
        return;
      }

      const canvas = editor.getCanvasContainer();
      if (!canvas) {
        layer.hidden = true;
        return;
      }

      const hostRect = canvasHost.getBoundingClientRect();
      const boundNodes = canvas.querySelectorAll(
        `[${BIND_MODE_ATTR}="api"][${BIND_FIELD_ATTR}]`,
      );
      const containers = canvas.querySelectorAll(`[${CONTENT_API_ENDPOINT_ATTR}]`);

      if (!boundNodes.length && !containers.length) {
        layer.hidden = true;
        return;
      }

      layer.hidden = false;

      for (const node of Array.from(boundNodes)) {
        if (!(node instanceof HTMLElement)) continue;
        const field = node.getAttribute(BIND_FIELD_ATTR)?.trim();
        if (!field) continue;

        const rect = node.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;

        const badge = doc.createElement("span");
        badge.className = "wm-canvas-api-badge";
        badge.textContent = field;
        badge.title = `API alanı: ${field}`;
        badge.style.left = `${rect.left - hostRect.left + 4}px`;
        badge.style.top = `${rect.top - hostRect.top + 4}px`;
        layer.appendChild(badge);
      }

      for (const node of Array.from(containers)) {
        if (!(node instanceof HTMLElement)) continue;
        const endpointId = node.getAttribute(CONTENT_API_ENDPOINT_ATTR)?.trim();
        if (!endpointId) continue;

        const rect = node.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;

        const badge = doc.createElement("span");
        badge.className = "wm-canvas-api-badge is-container";
        badge.textContent = "API";
        badge.title = `İçerik API: ${endpointId}`;
        badge.style.left = `${rect.right - hostRect.left - 36}px`;
        badge.style.top = `${rect.top - hostRect.top + 4}px`;
        layer.appendChild(badge);
      }
    };

    const onScrollOrResize = () => {
      if (enabled) render();
    };

    canvasHost.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return {
      refresh: render,
      destroy() {
        canvasHost.removeEventListener("scroll", onScrollOrResize);
        window.removeEventListener("resize", onScrollOrResize);
        layer.remove();
      },
      setEnabled(value: boolean) {
        enabled = value;
        render();
      },
      isEnabled() {
        return enabled;
      },
    };
  }
}
