/**
 * @fileoverview Seçili sayfa özellikleri paneli
 * @module panel/page-properties
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageMeta, SEOConfig } from "../../modules/page/index";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import {
  PropertyFormController,
  type PropertyField,
  type PropertyFormMountResult,
} from "../ui/property-form/property-form.controllers";

export const PAGE_PROPERTIES_ROOT_CLASS = "wm-page-properties-root" as const;
export const PAGE_PROPERTIES_FORM_CLASS = "wm-property-form" as const;
export const PAGE_PROPERTIES_EMPTY_CLASS = "wm-page-properties-empty" as const;
export const PAGE_PROPERTIES_STYLES_ID = "wm-page-properties-styles" as const;

const PAGE_PROPERTY_FIELDS: readonly PropertyField[] = [
  { path: "id", label: "ID", type: "string", section: "Genel", readOnly: true },
  { path: "title", label: "Başlık", type: "string", section: "Genel", placeholder: "Sayfa başlığı" },
  { path: "name", label: "Slug", type: "string", section: "Genel", placeholder: "sayfa-slug" },
  { path: "route", label: "Route", type: "path", section: "Genel", placeholder: "/" },
  { path: "description", label: "Açıklama", type: "textarea", section: "Genel" },
  { path: "layout", label: "Layout", type: "select", section: "Genel", options: [{ label: "—", value: "" }] },
  { path: "published", label: "Yayında", type: "boolean", section: "Genel" },
  { path: "meta.title", label: "Meta Başlık", type: "string", section: "Meta" },
  { path: "meta.description", label: "Meta Açıklama", type: "textarea", section: "Meta" },
  { path: "meta.keywords", label: "Anahtar Kelimeler", type: "string", section: "Meta", placeholder: "virgülle ayırın" },
  { path: "meta.ogImage", label: "OG Görsel", type: "string", section: "Meta", placeholder: "https://..." },
  { path: "meta.canonical", label: "Canonical URL", type: "string", section: "Meta" },
  { path: "meta.author", label: "Yazar", type: "string", section: "Meta" },
  { path: "seo.robots", label: "Robots", type: "string", section: "SEO", placeholder: "index, follow" },
  { path: "seo.sitemap", label: "Sitemap", type: "boolean", section: "SEO" },
  { path: "seo.priority", label: "Öncelik", type: "number", section: "SEO", placeholder: "0.5" },
  {
    path: "seo.changefreq",
    label: "Değişim Sıklığı",
    type: "select",
    section: "SEO",
    options: [
      { label: "—", value: "" },
      { label: "always", value: "always" },
      { label: "hourly", value: "hourly" },
      { label: "daily", value: "daily" },
      { label: "weekly", value: "weekly" },
      { label: "monthly", value: "monthly" },
      { label: "yearly", value: "yearly" },
      { label: "never", value: "never" },
    ],
  },
];

const PAGE_PROPERTIES_CSS = `
.${PAGE_PROPERTIES_ROOT_CLASS} {
  display: flex;
  flex-direction: column;
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
.${PAGE_PROPERTIES_EMPTY_CLASS} {
  padding: 1.5rem 0.75rem;
  font-size: var(--wm-font-size-sm);
  color: var(--wm-color-text-muted);
  text-align: center;
}
`;

export interface PagePropertiesMountOptions {
  readonly container: HTMLElement;
  readonly page?: Page;
  readonly layoutOptions?: readonly { readonly label: string; readonly value: string }[];
  readonly onChange: (updates: Partial<Page>) => void;
}

export interface PagePropertiesMountResult {
  readonly root: HTMLElement;
  update(page?: Page): void;
  destroy(): void;
}

function ensureStyles(doc: Document): void {
  if (doc.getElementById(PAGE_PROPERTIES_STYLES_ID)) return;
  const style = doc.createElement("style");
  style.id = PAGE_PROPERTIES_STYLES_ID;
  style.textContent = PAGE_PROPERTIES_CSS;
  doc.head.appendChild(style);
}

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) {
    return body;
  }
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) {
    return container;
  }
  return container;
}

function getByPath(page: Page, path: string): unknown {
  if (path === "meta.keywords") {
    const keywords = page.meta?.keywords;
    return keywords?.length ? keywords.join(", ") : "";
  }

  const parts = path.split(".");
  let current: unknown = page;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function buildPatch(path: string, value: unknown): Partial<Page> {
  if (path === "meta.keywords") {
    const text = String(value ?? "").trim();
    const keywords = text
      ? text.split(",").map((item) => item.trim()).filter(Boolean)
      : undefined;
    return { meta: { keywords } as PageMeta };
  }

  const parts = path.split(".");
  if (parts.length === 1) {
    return { [parts[0]!]: value } as Partial<Page>;
  }

  if (parts[0] === "meta") {
    return { meta: { [parts[1]!]: value } as PageMeta };
  }

  if (parts[0] === "seo") {
    return { seo: { [parts[1]!]: value } as SEOConfig };
  }

  return {};
}

function pageValues(page: Page): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of PAGE_PROPERTY_FIELDS) {
    values[field.path] = getByPath(page, field.path);
  }
  return values;
}

export namespace PagePropertiesController {
  export function mount(
    options: PagePropertiesMountOptions,
  ): PagePropertiesMountResult {
    const doc = options.container.ownerDocument;
    ensureStyles(doc);

    const target = resolveMountTarget(options.container);
    const root = doc.createElement("div");
    root.className = PAGE_PROPERTIES_ROOT_CLASS;
    target.appendChild(root);

    let formMount: PropertyFormMountResult | undefined;
    let activePageId: ID | undefined;

    const renderEmpty = () => {
      formMount?.destroy();
      formMount = undefined;
      root.replaceChildren();
      const empty = doc.createElement("p");
      empty.className = PAGE_PROPERTIES_EMPTY_CLASS;
      empty.textContent = "Düzenlemek için bir sayfa seçin.";
      root.appendChild(empty);
    };

    const resolveFields = (): readonly PropertyField[] => {
      if (!options.layoutOptions?.length) return PAGE_PROPERTY_FIELDS;
      return PAGE_PROPERTY_FIELDS.map((field) =>
        field.path === "layout"
          ? {
              ...field,
              options: [{ label: "—", value: "" }, ...options.layoutOptions!],
            }
          : field,
      );
    };

    const renderForm = (page: Page) => {
      formMount?.destroy();
      root.replaceChildren();

      formMount = PropertyFormController.mount({
        container: root,
        fields: resolveFields(),
        values: pageValues(page),
        onChange: (path, value) => {
          options.onChange(buildPatch(path, value));
        },
      });
    };

    if (options.page) {
      activePageId = options.page.id;
      renderForm(options.page);
    } else {
      renderEmpty();
    }

    return {
      root,
      update(page?: Page) {
        if (!page) {
          activePageId = undefined;
          renderEmpty();
          return;
        }

        if (page.id !== activePageId || !formMount) {
          activePageId = page.id;
          renderForm(page);
          return;
        }

        formMount.update(PAGE_PROPERTY_FIELDS, pageValues(page));
      },
      destroy() {
        formMount?.destroy();
        root.remove();
      },
    };
  }
}
