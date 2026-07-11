/**
 * @fileoverview Font-family picker (tema + sistem fontlar)
 * @module ui/style-controls/font-picker
 */
import type { Theme } from "../../../modules/theme/index";
import { createStyleFieldHeader } from "./style-field-header.helpers";
import { getStyleFieldLabel } from "../../panel/style-panel-i18n.helpers";
import type { StyleFieldDef } from "../../html/element-style.controllers";
import type { StyleEditPreset } from "../../html/responsive-style.helpers";
import type { HTMLElementTypes } from "../../../modules/html/index";
import { isFieldInherited, isFieldModified } from "./style-field-state.helpers";

export const SYSTEM_FONT_OPTIONS = [
  { label: "System UI", value: "system-ui, sans-serif" },
  { label: "Arial", value: "Arial, sans-serif" },
  { label: "Helvetica", value: "Helvetica, Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { label: "Courier New", value: "'Courier New', Courier, monospace" },
  { label: "Inter", value: "Inter, system-ui, sans-serif" },
  { label: "Roboto", value: "Roboto, system-ui, sans-serif" },
] as const;

/** Opsiyonel Google Fonts — export sırasında `<link>` enjeksiyonu uygulama sorumluluğundadır */
export const GOOGLE_FONT_OPTIONS = [
  { label: "Open Sans", value: "'Open Sans', sans-serif", googleId: "Open+Sans" },
  { label: "Lato", value: "'Lato', sans-serif", googleId: "Lato" },
  { label: "Montserrat", value: "'Montserrat', sans-serif", googleId: "Montserrat" },
  { label: "Poppins", value: "'Poppins', sans-serif", googleId: "Poppins" },
  { label: "Roboto Slab", value: "'Roboto Slab', serif", googleId: "Roboto+Slab" },
  { label: "Playfair Display", value: "'Playfair Display', serif", googleId: "Playfair+Display" },
] as const;

export function collectThemeFontOptions(
  theme: Theme | null | undefined,
): Array<{ label: string; value: string }> {
  if (!theme?.typography) return [];
  const prefix = "--font-";
  const options: Array<{ label: string; value: string }> = [];
  for (const [key, raw] of Object.entries(theme.typography as Record<string, string>)) {
    if (!raw?.trim()) continue;
    if (!key.startsWith(prefix)) continue;
    const tokenName = key.slice(prefix.length);
    if (!/family/i.test(tokenName)) continue;
    options.push({
      label: `Token: ${tokenName}`,
      value: `var(${key})`,
    });
  }
  return options;
}

export interface MountFontFamilyFieldOptions {
  readonly doc: Document;
  readonly element: HTMLElementTypes;
  readonly field: StyleFieldDef;
  readonly editPreset: StyleEditPreset;
  readonly value: string;
  readonly getTheme: () => Theme | null | undefined;
  readonly onChange: (value: string | undefined) => void;
  readonly onReset: () => void;
  readonly onBind?: () => void;
}

export function mountFontFamilyField(
  options: MountFontFamilyFieldOptions,
): { root: HTMLElement; refresh(el: HTMLElementTypes, value: string, preset: StyleEditPreset): void } {
  const { doc, field } = options;
  const root = doc.createElement("div");
  root.className = "wm-sp-control-block";

  const header = createStyleFieldHeader({
    doc,
    label: getStyleFieldLabel(field.cssProp),
    modified: isFieldModified(options.element, options.editPreset, field),
    inherited: isFieldInherited(options.element, options.editPreset, field),
    onReset: options.onReset,
    onBind: options.onBind,
  });

  const select = doc.createElement("select");
  select.className = "wm-sp-select wm-gs-select";

  const rebuildOptions = () => {
    const current = select.value;
    select.replaceChildren();
    const defaultOpt = doc.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = "(Varsayılan)";
    select.appendChild(defaultOpt);

    const themeGroup = doc.createElement("optgroup");
    themeGroup.label = "Tema";
    for (const opt of collectThemeFontOptions(options.getTheme())) {
      const option = doc.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      themeGroup.appendChild(option);
    }
    if (themeGroup.childElementCount > 0) select.appendChild(themeGroup);

    const systemGroup = doc.createElement("optgroup");
    systemGroup.label = "Sistem";
    for (const opt of SYSTEM_FONT_OPTIONS) {
      const option = doc.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      systemGroup.appendChild(option);
    }
    select.appendChild(systemGroup);

    const googleGroup = doc.createElement("optgroup");
    googleGroup.label = "Google Fonts";
    for (const opt of GOOGLE_FONT_OPTIONS) {
      const option = doc.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      option.dataset.googleFont = opt.googleId;
      googleGroup.appendChild(option);
    }
    select.appendChild(googleGroup);

    select.value = current || options.value;
  };

  rebuildOptions();
  select.value = options.value;

  select.addEventListener("change", () => {
    options.onChange(select.value === "" ? undefined : select.value);
    header.setModified(select.value !== "");
    header.setInherited(false);
  });

  root.append(header.root, select);

  return {
    root,
    refresh(el, value, preset) {
      rebuildOptions();
      select.value = value;
      const modified = isFieldModified(el, preset, field);
      header.setModified(modified);
      header.setInherited(!modified && isFieldInherited(el, preset, field));
    },
  };
}
