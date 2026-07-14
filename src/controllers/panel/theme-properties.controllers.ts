/**
 * @fileoverview Modern Global Styles tema paneli
 * @module panel/theme-properties
 */
import type Editor from "../editor/editor.controllers";
import { ThemeSchemaController } from "../theme/theme-schema.controllers";
import type { ThemePropertyField } from "../../modules/theme/theme-schema.types";
import { EDITOR_PANEL_BODY_CLASS } from "./panel.shell";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import {
  createColorControl,
  createGsRow,
  createThemeDimensionControlForPath,
} from "../ui/form-controls/form-controls.helpers";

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
  // name / mode / pairedThemeId üst bardaki swatch + mod ile yönetilir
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
const ICON_PLUS = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const ICON_PALETTE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2a6 6 0 1 0 0 12h1.2a1.8 1.8 0 0 0 0-3.6H8.6a.8.8 0 0 1 0-1.6h.9A3.2 3.2 0 1 0 8 2Z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="5.2" cy="6.2" r="0.9" fill="currentColor"/><circle cx="7.8" cy="4.8" r="0.9" fill="currentColor"/><circle cx="10.4" cy="6.2" r="0.9" fill="currentColor"/></svg>`;

function resolveFamilyMode(
  theme: { mode?: string; id: string },
  family: { lightThemeId: string; darkThemeId: string } | undefined,
): "light" | "dark" | "system" {
  if (theme.mode === "system") return "system";
  if (family && theme.id === family.darkThemeId) return "dark";
  if (theme.mode === "dark") return "dark";
  return "light";
}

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

function isThemeSizeField(path: string): boolean {
  return (
    path.includes("fontSize") ||
    path.includes("lineHeight") ||
    path.includes("spacing.") ||
    path.includes("radius.") ||
    path.includes("motion.")
  );
}

function getDimensionHandle(control: HTMLElement) {
  return (control as HTMLElement & { __wmDimension?: { readValue(): string; writeValue(v: unknown): void } }).__wmDimension;
}

function getColorHandle(control: HTMLElement) {
  return (control as HTMLElement & { __wmColor?: { readValue(): string | undefined; writeValue(v: unknown): void } }).__wmColor;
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

    const titleRow = doc.createElement("div");
    titleRow.className = "wm-gs-title-row";

    const title = doc.createElement("h2");
    title.className = "wm-gs-title";
    title.innerHTML = `${ICON_PALETTE}<span>Tema</span>`;

    const modeSelect = doc.createElement("select");
    modeSelect.className = "wm-gs-theme-select wm-gs-mode-select";
    modeSelect.title = "Mod";
    for (const opt of [
      { value: "light", label: "Açık" },
      { value: "dark", label: "Koyu" },
      { value: "system", label: "Sistem" },
    ]) {
      const option = doc.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      modeSelect.appendChild(option);
    }

    titleRow.append(title, modeSelect);

    const swatchBar = doc.createElement("div");
    swatchBar.className = "wm-gs-swatch-bar";
    swatchBar.setAttribute("role", "listbox");
    swatchBar.setAttribute("aria-label", "Tema ailesi");

    const swatchList = doc.createElement("div");
    swatchList.className = "wm-gs-swatch-list";

    const tools = doc.createElement("div");
    tools.className = "wm-gs-header-tools";
    tools.append(
      iconButton(doc, "Kopyala aile", ICON_COPY, () => {
        const theme = options.editor.getTheme();
        const familyId = theme?.familyId;
        if (!familyId) {
          options.editor.duplicateTheme();
          return;
        }
        const next = options.editor.getThemeFamilies().find((f) => f.id === familyId);
        if (!next) return;
        options.editor.createThemeFamily(
          `${next.name} Kopya`,
          next.swatch,
        );
      }),
      iconButton(doc, "CSS kopyala", ICON_CODE, () => {
        void navigator.clipboard?.writeText(options.editor.exportThemeCss());
      }),
      iconButton(
        doc,
        "Aileyi sil",
        ICON_TRASH,
        () => options.editor.removeThemeFamily(),
        true,
      ),
    );

    swatchBar.append(swatchList, tools);
    header.append(titleRow, swatchBar);

    const scroll = doc.createElement("div");
    scroll.className = "wm-gs-scroll";
    root.append(header, scroll);

    const controls = new Map<string, HTMLElement>();
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    let suppressChange = false;
    let activeThemeId: string | undefined;
    let activeFamilyId: string | undefined;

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

    const readValue = (
      field: ThemePropertyField,
      control: HTMLElement,
    ): unknown => {
      const dimension = getDimensionHandle(control);
      if (dimension) {
        const raw = dimension.readValue();
        return raw === "" ? undefined : raw;
      }
      const color = getColorHandle(control);
      if (color) {
        return color.readValue();
      }
      if (field.type === "color") {
        const text = control.querySelector(".wm-gs-hex") as HTMLInputElement;
        const raw = text?.value ?? "";
        return raw === "" ? undefined : raw;
      }
      const input = control as HTMLInputElement | HTMLSelectElement;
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
      const dimension = getDimensionHandle(control);
      if (dimension) {
        dimension.writeValue(value);
        return;
      }
      const color = getColorHandle(control);
      if (color) {
        color.writeValue(value);
        return;
      }
      if (field.type === "color") {
        const swatch = control.querySelector(".wm-gs-swatch") as HTMLInputElement;
        const text = control.querySelector(".wm-gs-hex") as HTMLInputElement;
        const hex = value ? normalizeHex(value) : "";
        if (text) text.value = hex;
        if (swatch && hex && /^#[0-9a-fA-F]{6}$/.test(hex)) {
          swatch.value = hex;
        }
        return;
      }
      if (field.type === "select") {
        (control as HTMLSelectElement).value = String(value ?? "");
        return;
      }
      (control as HTMLInputElement).value = String(value ?? "");
    };

    const createControl = (field: ThemePropertyField): HTMLElement => {
      if (field.type === "color") {
        const colorControl = createColorControl({
          doc,
          readOnly: field.readOnly,
          placeholder: field.placeholder,
          getTheme: () => options.editor.getTheme(),
          previewScope: options.editor.getCanvasContainer(),
          onChange: () => scheduleChange(field.path),
        });
        (colorControl.root as HTMLElement & { __wmColor?: typeof colorControl }).__wmColor =
          colorControl;
        return colorControl.root;
      }

      if (field.type === "select") {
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
      }

      if (isThemeSizeField(field.path)) {
        const dimension = createThemeDimensionControlForPath(doc, field.path, {
          readOnly: field.readOnly,
          getTheme: () => options.editor.getTheme(),
          previewScope: options.editor.getCanvasContainer(),
          onChange: () => scheduleChange(field.path),
          disableThemeTokens: true,
        });
        (dimension.root as HTMLElement & { __wmDimension?: typeof dimension }).__wmDimension =
          dimension;
        return dimension.root;
      }

      const input = doc.createElement("input");
      input.className = "wm-gs-input";
      input.placeholder = field.placeholder ?? "";
      input.addEventListener("input", () => scheduleChange(field.path));
      return input;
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

          const control = createControl(field);
          writeValue(field, control, values[field.path]);
          controls.set(field.path, control);

          const row = createGsRow(doc, field.label, control);
          body.appendChild(row);
        }

        sectionEl.append(toggle, body);
        scroll.appendChild(sectionEl);
      }
    };

    const renderSwatches = () => {
      const families = options.editor.getThemeFamilies();
      const theme = options.editor.getTheme();
      const currentFamilyId =
        theme?.familyId ??
        families.find(
          (f) => f.lightThemeId === theme?.id || f.darkThemeId === theme?.id,
        )?.id;

      swatchList.replaceChildren();
      for (const family of families) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "wm-gs-family-swatch";
        btn.title = family.name;
        btn.setAttribute("role", "option");
        btn.setAttribute(
          "aria-selected",
          String(family.id === currentFamilyId),
        );
        btn.style.setProperty("--wm-gs-swatch", family.swatch);
        if (family.id === currentFamilyId) {
          btn.classList.add("is-active");
        }
        btn.addEventListener("click", () => {
          const mode = resolveFamilyMode(
            theme ?? { id: "", mode: "light" },
            family,
          );
          options.editor.setActiveFamily(family.id, mode);
        });
        swatchList.appendChild(btn);
      }

      const addBtn = doc.createElement("button");
      addBtn.type = "button";
      addBtn.className = "wm-gs-family-swatch wm-gs-family-swatch-add";
      addBtn.title = "Yeni tema";
      addBtn.setAttribute("aria-label", "Yeni tema ailesi");
      addBtn.innerHTML = ICON_PLUS;
      addBtn.addEventListener("click", () =>
        options.editor.openCreateThemeFamilyModal(),
      );
      swatchList.appendChild(addBtn);

      activeFamilyId = currentFamilyId ? String(currentFamilyId) : undefined;
      void activeFamilyId;
    };

    const render = () => {
      const theme = options.editor.getTheme();
      const families = options.editor.getThemeFamilies();
      const family = families.find(
        (f) =>
          f.id === theme?.familyId ||
          f.lightThemeId === theme?.id ||
          f.darkThemeId === theme?.id,
      );

      renderSwatches();

      if (!theme) {
        activeThemeId = undefined;
        scroll.replaceChildren();
        controls.clear();
        return;
      }

      modeSelect.value = resolveFamilyMode(theme, family);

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

    modeSelect.addEventListener("change", () => {
      const theme = options.editor.getTheme();
      const families = options.editor.getThemeFamilies();
      const family =
        families.find((f) => f.id === theme?.familyId) ??
        families.find(
          (f) => f.lightThemeId === theme?.id || f.darkThemeId === theme?.id,
        );
      if (!family) return;
      const mode = modeSelect.value as "light" | "dark" | "system";
      options.editor.setActiveFamily(family.id, mode);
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
