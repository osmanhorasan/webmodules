/**
 * @fileoverview Seçili sayfa özellikleri paneli
 * @module panel/page-properties
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageMeta, SEOConfig } from "../../modules/page/index";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";

export const PAGE_PROPERTIES_ROOT_CLASS = "wm-page-properties-root" as const;
export const PAGE_PROPERTIES_FORM_CLASS = "wm-page-properties-form" as const;
export const PAGE_PROPERTIES_EMPTY_CLASS = "wm-page-properties-empty" as const;
export const PAGE_PROPERTIES_STYLES_ID = "wm-page-properties-styles" as const;

type FieldType = "string" | "number" | "boolean" | "textarea" | "path" | "select";

interface PropertyField {
  readonly path: string;
  readonly label: string;
  readonly type: FieldType;
  readonly section: string;
  readonly readOnly?: boolean;
  readonly placeholder?: string;
  readonly options?: readonly { readonly label: string; readonly value: string }[];
}

const PAGE_PROPERTY_FIELDS: readonly PropertyField[] = [
  { path: "id", label: "ID", type: "string", section: "Genel", readOnly: true },
  { path: "title", label: "Başlık", type: "string", section: "Genel", placeholder: "Sayfa başlığı" },
  { path: "name", label: "Slug", type: "string", section: "Genel", placeholder: "sayfa-slug" },
  { path: "route", label: "Route", type: "path", section: "Genel", placeholder: "/" },
  { path: "description", label: "Açıklama", type: "textarea", section: "Genel" },
  { path: "layout", label: "Layout ID", type: "string", section: "Genel", placeholder: "layout-id" },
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
.${PAGE_PROPERTIES_FORM_CLASS} {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0.75rem;
}
.${PAGE_PROPERTIES_EMPTY_CLASS} {
  padding: 1.5rem 0.75rem;
  font-size: 0.875rem;
  color: #888;
  text-align: center;
}
.wm-prop-section {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}
.wm-prop-section-title {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #888;
  border-bottom: 1px solid #eee;
  padding-bottom: 0.375rem;
}
.wm-prop-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.wm-prop-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #444;
}
.wm-prop-input,
.wm-prop-textarea,
.wm-prop-select {
  width: 100%;
  border: 1px solid #ddd;
  border-radius: 5px;
  padding: 0.4375rem 0.5rem;
  font: inherit;
  font-size: 0.8125rem;
  color: #222;
  background: #fff;
  box-sizing: border-box;
}
.wm-prop-input:focus,
.wm-prop-textarea:focus,
.wm-prop-select:focus {
  outline: none;
  border-color: #666;
}
.wm-prop-input[readonly],
.wm-prop-textarea[readonly] {
  background: #f5f5f5;
  color: #666;
}
.wm-prop-textarea {
  min-height: 4rem;
  resize: vertical;
}
.wm-prop-checkbox-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  color: #333;
}
.wm-prop-checkbox-row input {
  width: 0.9375rem;
  height: 0.9375rem;
}
`;

export interface PagePropertiesMountOptions {
  readonly container: HTMLElement;
  readonly page?: Page;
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

function readControlValue(field: PropertyField, control: HTMLElement): unknown {
  if (field.type === "boolean") {
    return (control as HTMLInputElement).checked;
  }
  if (field.type === "number") {
    const raw = (control as HTMLInputElement).value;
    return raw === "" ? undefined : Number(raw);
  }
  if (field.type === "select") {
    const value = (control as HTMLSelectElement).value;
    return value === "" ? undefined : value;
  }
  const raw = (control as HTMLInputElement | HTMLTextAreaElement).value;
  return raw === "" ? undefined : raw;
}

function writeControlValue(
  field: PropertyField,
  control: HTMLElement,
  value: unknown,
): void {
  if (field.type === "boolean") {
    (control as HTMLInputElement).checked = Boolean(value);
    return;
  }
  if (field.type === "number") {
    (control as HTMLInputElement).value =
      value === undefined || value === null ? "" : String(value);
    return;
  }
  if (field.type === "select") {
    (control as HTMLSelectElement).value = String(value ?? "");
    return;
  }
  (control as HTMLInputElement | HTMLTextAreaElement).value = String(value ?? "");
}

function createControl(
  doc: Document,
  field: PropertyField,
): HTMLElement {
  if (field.type === "boolean") {
    const checkbox = doc.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "wm-prop-input";
    checkbox.disabled = Boolean(field.readOnly);
    return checkbox;
  }

  if (field.type === "textarea") {
    const textarea = doc.createElement("textarea");
    textarea.className = "wm-prop-textarea";
    textarea.placeholder = field.placeholder ?? "";
    textarea.readOnly = Boolean(field.readOnly);
    return textarea;
  }

  if (field.type === "select") {
    const select = doc.createElement("select");
    select.className = "wm-prop-select";
    select.disabled = Boolean(field.readOnly);
    for (const option of field.options ?? []) {
      const opt = doc.createElement("option");
      opt.value = option.value;
      opt.textContent = option.label;
      select.appendChild(opt);
    }
    return select;
  }

  const input = doc.createElement("input");
  input.className = "wm-prop-input";
  input.type = field.type === "number" ? "number" : "text";
  input.placeholder = field.placeholder ?? "";
  input.readOnly = Boolean(field.readOnly);
  if (field.type === "number") {
    input.min = "0";
    input.max = "1";
    input.step = "0.1";
  }
  return input;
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

    const controls = new Map<string, HTMLElement>();
    let activePageId: ID | undefined;
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    let suppressChange = false;

    const scheduleChange = (path: string, control: HTMLElement) => {
      if (suppressChange) return;

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const value = readControlValue(
          PAGE_PROPERTY_FIELDS.find((field) => field.path === path)!,
          control,
        );
        options.onChange(buildPatch(path, value));
      }, 350);
    };

    const renderForm = (page: Page) => {
      controls.clear();
      root.replaceChildren();

      const form = doc.createElement("div");
      form.className = PAGE_PROPERTIES_FORM_CLASS;

      const sections = new Map<string, HTMLElement>();

      for (const field of PAGE_PROPERTY_FIELDS) {
        let section = sections.get(field.section);
        if (!section) {
          section = doc.createElement("section");
          section.className = "wm-prop-section";

          const title = doc.createElement("h3");
          title.className = "wm-prop-section-title";
          title.textContent = field.section;
          section.appendChild(title);

          sections.set(field.section, section);
          form.appendChild(section);
        }

        const wrapper = doc.createElement("div");
        wrapper.className = "wm-prop-field";

        if (field.type !== "boolean") {
          const label = doc.createElement("label");
          label.className = "wm-prop-label";
          label.textContent = field.label;
          wrapper.appendChild(label);
        }

        const control = createControl(doc, field);
        writeControlValue(field, control, getByPath(page, field.path));
        controls.set(field.path, control);

        if (field.type === "boolean") {
          const row = doc.createElement("label");
          row.className = "wm-prop-checkbox-row";
          row.append(control, doc.createTextNode(field.label));
          wrapper.appendChild(row);
        } else {
          wrapper.appendChild(control);
        }

        if (!field.readOnly) {
          const eventName =
            field.type === "boolean" || field.type === "select"
              ? "change"
              : "input";
          control.addEventListener(eventName, () => {
            scheduleChange(field.path, control);
          });
        }

        section.appendChild(wrapper);
      }

      root.appendChild(form);
    };

    const renderEmpty = () => {
      controls.clear();
      root.replaceChildren();
      const empty = doc.createElement("p");
      empty.className = PAGE_PROPERTIES_EMPTY_CLASS;
      empty.textContent = "Düzenlemek için bir sayfa seçin.";
      root.appendChild(empty);
    };

    const setValues = (page: Page) => {
      suppressChange = true;
      for (const field of PAGE_PROPERTY_FIELDS) {
        const control = controls.get(field.path);
        if (control) {
          writeControlValue(field, control, getByPath(page, field.path));
        }
      }
      suppressChange = false;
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

        if (page.id !== activePageId || controls.size === 0) {
          activePageId = page.id;
          renderForm(page);
          return;
        }

        setValues(page);
      },
      destroy() {
        clearTimeout(debounceTimer);
        root.remove();
      },
    };
  }
}
