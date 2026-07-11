/**
 * @fileoverview Demo Tailwind utility kartı (küçük derlenmiş CSS subset)
 * @module demo/tailwind-card
 */
import type { ID } from "../../modules/common/index";
import type { Component } from "../../modules/component/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { ComponentControllers } from "../component/component.controllers";
import { BlockControllers } from "../block/block.controllers";
import { HTMLElementControllers } from "../html/html_element.controllers";

export const DEMO_TAILWIND_CARD_COMPONENT_ID = "demo-tw-card" as ID;

/** Kullanılan utility class'ların derlenmiş subset'i (tam Tailwind bundle değil) */
export const DEMO_TAILWIND_CARD_CSS = `
.rounded-xl { border-radius: 0.75rem; }
.border { border-width: 1px; border-style: solid; }
.border-slate-200 { border-color: #e2e8f0; }
.bg-white { background-color: #ffffff; }
.p-6 { padding: 1.5rem; }
.shadow-sm { box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05); }
.max-w-sm { max-width: 24rem; }
.text-lg { font-size: 1.125rem; line-height: 1.75rem; }
.font-semibold { font-weight: 600; }
.text-slate-900 { color: #0f172a; }
.mt-2 { margin-top: 0.5rem; }
.text-sm { font-size: 0.875rem; line-height: 1.25rem; }
.text-slate-600 { color: #475569; }
.m-4 { margin: 1rem; }
`.trim();

function buildCardElement(): HTMLElementTypes {
  return HTMLElementControllers.create("article", {
    attributes: {
      class:
        "rounded-xl border border-slate-200 bg-white p-6 shadow-sm max-w-sm m-4",
    } as Record<string, unknown>,
    children: [
      HTMLElementControllers.create("h3", {
        content: "Tailwind demo kart",
        attributes: {
          class: "text-lg font-semibold text-slate-900",
        } as Record<string, unknown>,
      }),
      HTMLElementControllers.create("p", {
        content:
          "Derlenmiş utility CSS component.styles içinde. HTML'den içe aktar → CSS yapıştır.",
        attributes: {
          class: "mt-2 text-sm text-slate-600",
        } as Record<string, unknown>,
      }),
    ] as unknown as readonly HTMLElement[],
  });
}

/** Palette / proje kütüphanesi için component tanımı */
export function buildDemoTailwindCardComponent(): Component {
  return ComponentControllers.create(
    DEMO_TAILWIND_CARD_COMPONENT_ID,
    "Tailwind Kart",
    buildCardElement(),
    {
      category: "content",
      group: "Demo",
      styles: DEMO_TAILWIND_CARD_CSS,
      metadata: {
        id: DEMO_TAILWIND_CARD_COMPONENT_ID,
        type: "component",
        category: "content",
        label: "Tailwind Kart",
        description: "Utility class + derlenmiş CSS subset demo",
        icon: "layout",
      },
    },
  );
}

/** Sayfaya yerleştirilecek block instance */
export function buildDemoTailwindCardInstance(): HTMLElementTypes {
  return BlockControllers.prepareElementForEditor(
    buildCardElement(),
    "inst-demo-tw-card" as ID,
    DEMO_TAILWIND_CARD_COMPONENT_ID,
  );
}
