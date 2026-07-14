/**
 * @fileoverview Demo UI Kit paketi (ürün içi örnek)
 * @module extension/demo-kit
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type { ExtensionPackage } from "../../modules/extension/index";
import { HTMLElementControllers } from "../html/html_element.controllers";
import { defineExtension } from "./extension-define.helpers";
import { registerLocalRegistryPackage } from "./extension-registry.controllers";

export const DEMO_UI_KIT_ID = "webmodules.demo-ui-kit" as const;

function cardComponent(): Component {
  return {
    id: "demo-kit-card" as ID,
    name: "Demo Kart",
    category: "content",
    group: "Demo UI Kit",
    element: HTMLElementControllers.create("article", {
      attributes: {
        class: "wm-editor-block",
        style:
          "padding:1.25rem;border:1px solid var(--color-border,#e2e8f0);border-radius:12px;background:var(--color-surface,#fff);max-width:22rem",
      } as Record<string, unknown>,
      children: [
        HTMLElementControllers.create("h3", {
          content: "Demo Kart",
          attributes: {
            style: "margin:0 0 0.5rem;font-size:1.125rem",
          } as Record<string, unknown>,
        }),
        HTMLElementControllers.create("p", {
          content: "UI Kit install ile gelen örnek bileşen.",
          attributes: {
            style: "margin:0;color:var(--color-text-muted,#64748b);font-size:0.875rem",
          } as Record<string, unknown>,
        }),
      ] as unknown as readonly HTMLElement[],
    }),
    metadata: {
      id: "demo-kit-card" as ID,
      type: "component",
      category: "content",
      label: "Demo Kart",
      description: "Demo UI Kit kartı",
      icon: "layout",
    },
    styles: `
.demo-kit-card-accent { color: var(--color-primary, #2563eb); }
`.trim(),
    version: "1.0.0",
  };
}

function badgeComponent(): Component {
  return {
    id: "demo-kit-badge" as ID,
    name: "Demo Rozet",
    category: "ui",
    group: "Demo UI Kit",
    element: HTMLElementControllers.create("span", {
      content: "Yeni",
      attributes: {
        class: "wm-editor-block",
        style:
          "display:inline-block;padding:0.2rem 0.55rem;border-radius:999px;background:var(--color-primary,#2563eb);color:#fff;font-size:0.75rem;font-weight:600",
      } as Record<string, unknown>,
    }),
    metadata: {
      id: "demo-kit-badge" as ID,
      type: "component",
      category: "ui",
      label: "Demo Rozet",
      icon: "tag",
    },
    version: "1.0.0",
  };
}

/** Kurulabilir demo UI kit paketi */
export function buildDemoUiKitPackage(): ExtensionPackage {
  return defineExtension({
    manifest: {
      id: DEMO_UI_KIT_ID,
      name: "Webmodules Demo UI Kit",
      version: "1.0.0",
      kind: "ui-kit",
      description: "Örnek kart ve rozet bileşenleri — install testi için",
      author: "Webmodules",
      license: "MIT",
      engines: { webmodules: "^2.0.0" },
      contributes: {
        components: true,
      },
      changelog: "1.0.0 — ilk demo kit",
    },
    content: {
      components: [cardComponent(), badgeComponent()],
    },
  });
}

/** Bellek registry'ye demo kiti kaydet (Keşfet sekmesi) */
export function seedDemoUiKitRegistry(): ExtensionPackage {
  const pkg = buildDemoUiKitPackage();
  registerLocalRegistryPackage(pkg);
  return pkg;
}
