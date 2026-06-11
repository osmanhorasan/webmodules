/**
 * @fileoverview Proje ayarları modal içeriği
 * @module panel/project-settings
 */
import type { ProjectSchema } from "../../modules/project/index";
import type Editor from "../editor/editor.controllers";
import {
  PropertyFormController,
  type PropertyField,
} from "../ui/property-form/property-form.controllers";

const BASE_PROJECT_SETTINGS_FIELDS: readonly Omit<PropertyField, "options">[] = [
  { path: "metadata.name", label: "Proje adı", type: "string", section: "Genel" },
  { path: "metadata.version", label: "Sürüm", type: "string", section: "Genel" },
  { path: "metadata.description", label: "Açıklama", type: "textarea", section: "Genel" },
  { path: "metadata.author", label: "Yazar", type: "string", section: "Genel" },
  { path: "config.defaultTheme", label: "Varsayılan tema", type: "string", section: "Yapılandırma" },
  { path: "config.defaultRoute", label: "Varsayılan route", type: "path", section: "Yapılandırma" },
  { path: "config.maxUploadSize", label: "Max upload (byte)", type: "number", section: "Yapılandırma" },
  { path: "config.enableDarkMode", label: "Koyu mod desteği", type: "boolean", section: "Yapılandırma" },
];

function buildProjectSettingsFields(project: ProjectSchema): PropertyField[] {
  const layoutOptions = [
    { label: "— Kapalı", value: "" },
    ...(project.layouts ?? []).map((layout) => ({
      label: layout.name,
      value: layout.id,
    })),
  ];

  const fields: PropertyField[] = [
    ...BASE_PROJECT_SETTINGS_FIELDS.slice(0, 4),
    {
      path: "config.defaultLayout",
      label: "Varsayılan layout (tüm sayfalarda)",
      type: "select",
      section: "Yapılandırma",
      options: layoutOptions,
    },
    ...BASE_PROJECT_SETTINGS_FIELDS.slice(4),
  ];

  return fields;
}

function getByPath(source: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = source;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function projectToFlatValues(
  project: ProjectSchema,
  fields: readonly PropertyField[],
): Record<string, unknown> {
  const root = {
    metadata: { ...project.metadata },
    config: { ...(project.config ?? {}) },
  } as Record<string, unknown>;

  const values: Record<string, unknown> = {};
  for (const field of fields) {
    const raw = getByPath(root, field.path);
    if (field.path === "config.defaultLayout") {
      values[field.path] = raw ?? "";
      continue;
    }
    values[field.path] = raw;
  }
  return values;
}

function setByPath(target: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split(".");
  let cur: Record<string, unknown> = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i]!;
    if (!cur[key] || typeof cur[key] !== "object") {
      cur[key] = {};
    }
    cur = cur[key] as Record<string, unknown>;
  }
  const leaf = parts[parts.length - 1]!;
  if (path === "config.defaultLayout" && (value === "" || value === undefined)) {
    delete cur[leaf];
    return;
  }
  cur[leaf] = value;
}

function deepMerge<T extends Record<string, unknown>>(
  base: T,
  patch: Record<string, unknown>,
): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      out[key] &&
      typeof out[key] === "object"
    ) {
      out[key] = deepMerge(
        out[key] as Record<string, unknown>,
        value as Record<string, unknown>,
      );
    } else {
      out[key] = value;
    }
  }
  return out as T;
}

export interface ProjectSettingsMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
  readonly onChange?: () => void;
}

export interface ProjectSettingsMountResult {
  readonly root: HTMLElement;
  destroy(): void;
}

export namespace ProjectSettingsController {
  export function mount(options: ProjectSettingsMountOptions): ProjectSettingsMountResult {
    let fields = buildProjectSettingsFields(options.editor.getProject());
    let values = projectToFlatValues(options.editor.getProject(), fields);

    const form = PropertyFormController.mount({
      container: options.container,
      fields,
      values,
      onChange: (path, value) => {
        const patch: Record<string, unknown> = {};
        setByPath(patch, path, value);
        const current = options.editor.getProject();
        const next = deepMerge(
          current as unknown as Record<string, unknown>,
          patch,
        ) as unknown as ProjectSchema;
        options.editor.importProject(next);
        fields = buildProjectSettingsFields(next);
        values = projectToFlatValues(next, fields);
        form.update(fields, values);
        options.onChange?.();
      },
    });

    return {
      root: form.root,
      destroy() {
        form.destroy();
      },
    };
  }
}
