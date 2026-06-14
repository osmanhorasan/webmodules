/**
 * @fileoverview Modern Global Styles tema paneli
 * @module panel/theme-properties
 */
import type Editor from "../editor/editor.controllers";
import { ThemeSchemaController } from "../theme/theme-schema.controllers";
import type { ThemePropertyField } from "../../modules/theme/theme-schema.types";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export const THEME_PROPERTIES_ROOT_CLASS = "wm-global-styles" as const;
export const THEME_PROPERTIES_STYLES_ID = "wm-global-styles-styles" as const;

export interface ThemePropertiesMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
}

export interface ThemePropertiesMountResult {
  readonly root: HTMLElement;
  refresh(): void;
  destroy(): void;
}

interface UiSection {
  readonly id: string;
  readonly title: string;
  readonly defaultOpen: boolean;
  readonly paths: readonly string[];
}

const UI_SECTIONS: readonly UiSection[] = [
  {
    id: "theme",
    title: "Tema",
    defaultOpen: false,
    paths: ["name", "mode", "pairedThemeId"],
  },
  {
    id: "colors",
    title: "Renkler",
    defaultOpen: true,
    paths: [
      "colors.primary",
      "colors.secondary",
      "colors.accent",
      "colors.success",
      "colors.warning",
      "colors.error",
      "colors.info",
    ],
  },
  {
    id: "body",
    title: "Gövde",
    defaultOpen: true,
    paths: [
      "colors.background",
      "colors.text",
      "colors.textMuted",
      "colors.border",
      "colors.surface",
      "typography.fontSize",
      "typography.lineHeight",
      "typography.fontFamily",
    ],
  },
  {
    id: "heading",
    title: "Başlık",
    defaultOpen: false,
    paths: [
      "colors.text",
      "typography.fontSizeLg",
      "typography.lineHeight",
      "typography.fontFamilyHeading",
      "typography.fontWeightBold",
    ],
  },
  {
    id: "subheading",
    title: "Alt Başlık",
    defaultOpen: false,
    paths: [
      "colors.textMuted",
      "typography.fontSizeSm",
      "typography.lineHeight",
      "typography.fontFamily",
      "typography.fontWeight",
    ],
  },
  {
    id: "spacing",
    title: "Boşluk",
    defaultOpen: false,
    paths: [
      "spacing.xs",
      "spacing.sm",
      "spacing.md",
      "spacing.lg",
      "spacing.xl",
      "spacing.xxl",
    ],
  },
  {
    id: "radius",
    title: "Köşeler",
    defaultOpen: false,
    paths: ["radius.sm", "radius.md", "radius.lg", "radius.full"],
  },
  {
    id: "shadows",
    title: "Gölgeler",
    defaultOpen: false,
    paths: ["shadows.sm", "shadows.md", "shadows.lg"],
  },
  {
    id: "motion",
    title: "Animasyon",
    defaultOpen: false,
    paths: ["motion.duration", "motion.durationFast", "motion.easing"],
  },
];


const ICON_COPY = `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.25"/><path d="M3 11V3h8" fill="none" stroke="currentColor" stroke-width="1.25"/></svg>`;
const ICON_TRASH = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1M6 7v5M10 7v5M4 4l.5 9a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L12 4" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>`;
const ICON_CODE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 4L2 8l3 4M11 4l3 4-3 4M9 3l-2 10" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>`;
const ICON_CHEVRON = `<svg class="wm-gs-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;

function resolveMountTarget(container: HTMLElement): HTMLElement {
  const body = container.querySelector(`.${EDITOR_PANEL_BODY_CLASS}`);
  if (body instanceof HTMLElement) return body;
  if (container.classList.contains(EDITOR_PANEL_BODY_CLASS)) return container;
  return container;
}

function normalizeHex(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "#000000";
  return raw.startsWith("#") ? raw : `#${raw}`;
}

function parseUnit(value: unknown): { amount: string; unit: string } {
  const raw = String(value ?? "").trim();
  const match = raw.match(/^([\d.]+)\s*(.*)$/);
  if (!match) return { amount: raw, unit: "" };
  return { amount: match[1] ?? "", unit: match[2] ?? "" };
}

function iconButton(
  doc: Document,
  title: string,
  html: string,
  onClick: () => void,
  danger = false,
): HTMLButtonElement {
  const btn = doc.createElement("button");
  btn.type = "button";
  btn.className = danger
    ? "wm-gs-icon-btn wm-gs-icon-btn-danger"
    : "wm-gs-icon-btn";
  btn.title = title;
  btn.setAttribute("aria-label", title);
  btn.innerHTML = html;
  btn.addEventListener("click", onClick);
  return btn;
}

export namespace ThemePropertiesController {
  export function mount(
    options: ThemePropertiesMountOptions,
  ): ThemePropertiesMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const target = resolveMountTarget(options.container);
    const root = doc.createElement("div");
    root.className = THEME_PROPERTIES_ROOT_CLASS;
    target.appendChild(root);

    const header = doc.createElement("header");
    header.className = "wm-gs-header";

    const title = doc.createElement("h2");
    title.className = "wm-gs-title";
    title.textContent = "Tema";

    const tools = doc.createElement("div");
    tools.className = "wm-gs-header-tools";

    const select = doc.createElement("select");
    select.className = "wm-gs-theme-select";
    select.title = "Aktif tema";

    tools.append(
      select,
      iconButton(doc, "Kopyala", ICON_COPY, () =>
        options.editor.duplicateTheme(),
      ),
      iconButton(doc, "CSS kopyala", ICON_CODE, () => {
        void navigator.clipboard?.writeText(options.editor.exportThemeCss());
      }),
      iconButton(
        doc,
        "Sil",
        ICON_TRASH,
        () => options.editor.removeTheme(),
        true,
      ),
    );

    header.append(title, tools);

    const scroll = doc.createElement("div");
    scroll.className = "wm-gs-scroll";
    root.append(header, scroll);

    const controls = new Map<string, HTMLElement>();
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    let suppressChange = false;
    let activeThemeId: string | undefined;

    const scheduleChange = (path: string) => {
      if (suppressChange) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const control = controls.get(path);
        if (!control) return;
        const field = fieldByPath.get(path);
        if (!field) return;
        const value = readValue(field, control);
        const patch = ThemeSchemaController.buildPatchFromPath(path, value);
        options.editor.updateTheme(patch);
      }, 280);
    };

    const fieldByPath = new Map<string, ThemePropertyField>();

    const resolveInput = (
      control: HTMLElement,
    ): HTMLInputElement | HTMLSelectElement => {
      if (control.classList.contains("wm-gs-input-unit")) {
        return control.querySelector(".wm-gs-input") as HTMLInputElement;
      }
      return control as HTMLInputElement | HTMLSelectElement;
    };

    const readValue = (
      field: ThemePropertyField,
      control: HTMLElement,
    ): unknown => {
      if (field.type === "color") {
        const text = control.querySelector(".wm-gs-hex") as HTMLInputElement;
        const raw = text?.value ?? "";
        return raw === "" ? undefined : raw;
      }
      const input = resolveInput(control);
      if (field.type === "select") {
        return (input as HTMLSelectElement).value || undefined;
      }
      if (field.type === "number") {
        return input.value === "" ? undefined : Number(input.value);
      }
      return input.value === "" ? undefined : input.value;
    };

    const writeValue = (
      field: ThemePropertyField,
      control: HTMLElement,
      value: unknown,
    ): void => {
      if (field.type === "color") {
        const swatch = control.querySelector(
          ".wm-gs-swatch",
        ) as HTMLInputElement;
        const text = control.querySelector(".wm-gs-hex") as HTMLInputElement;
        const hex = value ? normalizeHex(value) : "";
        if (text) text.value = hex;
        if (swatch && hex && /^#[0-9a-fA-F]{6}$/.test(hex)) {
          swatch.value = hex;
        }
        return;
      }
      if (field.type === "select") {
        (resolveInput(control) as HTMLSelectElement).value = String(
          value ?? "",
        );
        return;
      }
      resolveInput(control).value = String(value ?? "");
    };

    const createColorControl = (field: ThemePropertyField): HTMLElement => {
      const wrap = doc.createElement("div");
      wrap.className = "wm-gs-color-wrap";

      const swatch = doc.createElement("input");
      swatch.type = "color";
      swatch.className = "wm-gs-swatch";

      const text = doc.createElement("input");
      text.className = "wm-gs-input wm-gs-hex";
      text.placeholder = "#000000";

      swatch.addEventListener("input", () => {
        text.value = swatch.value;
        scheduleChange(field.path);
      });
      text.addEventListener("input", () => {
        if (/^#[0-9a-fA-F]{6}$/i.test(text.value)) {
          swatch.value = text.value;
        }
        scheduleChange(field.path);
      });

      wrap.append(swatch, text);
      return wrap;
    };

    const createTextControl = (field: ThemePropertyField): HTMLElement => {
      const placeholder = field.placeholder ?? "";
      const isSizeField =
        field.path.includes("fontSize") ||
        field.path.includes("lineHeight") ||
        field.path.includes("spacing.") ||
        field.path.includes("radius.") ||
        field.path.includes("motion.");

      if (isSizeField) {
        const wrap = doc.createElement("div");
        wrap.className = "wm-gs-input-unit";
        const input = doc.createElement("input");
        input.className = "wm-gs-input";
        input.placeholder = placeholder;
        const unit = doc.createElement("span");
        unit.className = "wm-gs-unit";
        unit.textContent =
          field.path.includes("lineHeight") && !field.path.includes("font")
            ? ""
            : field.path.includes("motion.")
              ? "ms"
              : field.path.includes("spacing.") ||
                  field.path.includes("radius.")
                ? "px"
                : field.path.includes("fontSize")
                  ? "rem"
                  : "";
        input.addEventListener("input", () => scheduleChange(field.path));
        wrap.append(input, unit);
        return wrap;
      }

      const input = doc.createElement("input");
      input.className = "wm-gs-input";
      input.placeholder = placeholder;
      input.addEventListener("input", () => scheduleChange(field.path));
      return input;
    };

    const createSelectControl = (field: ThemePropertyField): HTMLElement => {
      const selectEl = doc.createElement("select");
      selectEl.className = "wm-gs-select";
      for (const opt of field.options ?? []) {
        const option = doc.createElement("option");
        option.value = opt.value;
        option.textContent = opt.label;
        selectEl.appendChild(option);
      }
      selectEl.addEventListener("change", () => scheduleChange(field.path));
      return selectEl;
    };

    const createControl = (field: ThemePropertyField): HTMLElement => {
      if (field.type === "color") return createColorControl(field);
      if (field.type === "select") return createSelectControl(field);
      return createTextControl(field);
    };

    const buildSections = (
      fields: ThemePropertyField[],
      values: Record<string, unknown>,
    ) => {
      scroll.replaceChildren();
      controls.clear();
      fieldByPath.clear();

      for (const field of fields) {
        fieldByPath.set(field.path, field);
      }

      const customFields = fields.filter(
        (field) => field.section === "Özel" || field.path === "id",
      );

      const sections: UiSection[] = [
        ...UI_SECTIONS,
        ...(customFields.length
          ? [
              {
                id: "custom",
                title: "Özel",
                defaultOpen: false,
                paths: customFields.map((f) => f.path),
              },
            ]
          : []),
      ];

      for (const section of sections) {
        const sectionFields = section.paths
          .map((path) => fieldByPath.get(path))
          .filter((field): field is ThemePropertyField => Boolean(field));

        if (!sectionFields.length) continue;

        const sectionEl = doc.createElement("section");
        sectionEl.className = "wm-gs-section";
        if (section.defaultOpen) {
          sectionEl.classList.add("is-open");
        }

        const toggle = doc.createElement("button");
        toggle.type = "button";
        toggle.className = "wm-gs-section-toggle";
        toggle.innerHTML = `<span>${section.title}</span>${ICON_CHEVRON}`;
        toggle.addEventListener("click", () => {
          sectionEl.classList.toggle("is-open");
        });

        const body = doc.createElement("div");
        body.className = "wm-gs-section-body";

        for (const field of sectionFields) {
          if (field.readOnly) continue;

          const row = doc.createElement("div");
          row.className = "wm-gs-row";

          const label = doc.createElement("span");
          label.className = "wm-gs-label";
          label.textContent = field.label;

          const control = createControl(field);
          writeValue(field, control, values[field.path]);
          controls.set(field.path, control);

          row.append(label, control);
          body.appendChild(row);
        }

        sectionEl.append(toggle, body);
        scroll.appendChild(sectionEl);
      }
    };

    const render = () => {
      const themes = options.editor.getThemes();
      const theme = options.editor.getTheme();

      select.replaceChildren();
      for (const item of themes) {
        const opt = doc.createElement("option");
        opt.value = item.id;
        opt.textContent = item.name;
        select.appendChild(opt);
      }

      if (!theme) {
        activeThemeId = undefined;
        scroll.replaceChildren();
        controls.clear();
        return;
      }

      select.value = theme.id;

      const fields = ThemeSchemaController.buildFieldsForTheme(theme);
      const values = ThemeSchemaController.getValuesForTheme(theme, fields);

      if (theme.id !== activeThemeId) {
        buildSections(fields, values);
        activeThemeId = theme.id;
        return;
      }

      suppressChange = true;
      for (const field of fields) {
        const control = controls.get(field.path);
        if (control) {
          writeValue(field, control, values[field.path]);
        }
      }
      suppressChange = false;
    };

    select.addEventListener("change", () => {
      options.editor.setActiveTheme(select.value);
    });

    render();

    return {
      root,
      refresh: render,
      destroy() {
        clearTimeout(debounceTimer);
        root.remove();
      },
    };
  }
}
