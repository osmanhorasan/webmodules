/**
 * @fileoverview Proje tema kütüphanesi CRUD + aile (family) API
 * @module theme/library
 */
import type { ID, Timestamp } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type {
  Theme,
  ThemeFamilySummary,
  ThemeLibrary,
  ThemeMode,
} from "../../modules/theme/index";
import {
  DEFAULT_DARK_THEME,
  DEFAULT_LIGHT_THEME,
  DEFAULT_LIGHT_THEME_ID,
  DEFAULT_THEME_PRESETS,
  FAMILY_NEUTRAL_ID,
} from "../../modules/theme/theme.defaults";
import { ThemeControllers } from "./theme.controllers";
import { generateThemeFamilyPair } from "./theme-palette.helpers";

function cloneTheme(theme: Theme): Theme {
  return JSON.parse(JSON.stringify(theme)) as Theme;
}

function generateThemeId(): ID {
  return `theme-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` as ID;
}

function resolveFamilyId(theme: Theme): ID {
  return theme.familyId ?? (`family-${theme.id}` as ID);
}

export namespace ThemeLibraryController {
  export function getThemes(project: ProjectSchema): Theme[] {
    if (project.themes?.length) {
      return project.themes.map((theme) => ThemeControllers.refreshVariables(theme));
    }
    if (project.theme) {
      return [ThemeControllers.refreshVariables(project.theme)];
    }
    return DEFAULT_THEME_PRESETS.map(cloneTheme);
  }

  export function getActiveThemeId(project: ProjectSchema): ID {
    return (
      project.config?.defaultTheme ??
      project.theme?.id ??
      DEFAULT_LIGHT_THEME_ID
    );
  }

  export function getActiveTheme(project: ProjectSchema): Theme {
    const themes = getThemes(project);
    const activeId = getActiveThemeId(project);
    const found = themes.find((theme) => theme.id === activeId);
    return found ?? themes[0] ?? ThemeControllers.refreshVariables(DEFAULT_LIGHT_THEME);
  }

  export function syncProjectThemes(
    project: ProjectSchema,
    themes: readonly Theme[],
    activeThemeId: ID,
  ): ProjectSchema {
    const normalized = themes.map((theme) => ThemeControllers.refreshVariables(theme));
    const active =
      normalized.find((theme) => theme.id === activeThemeId) ?? normalized[0];

    if (!active) {
      throw new Error("En az bir tema gerekli");
    }

    return {
      ...project,
      themes: normalized,
      theme: active,
      config: {
        ...project.config,
        defaultTheme: active.id,
        enableDarkMode: project.config?.enableDarkMode ?? true,
      },
    };
  }

  export function ensureLibrary(project: ProjectSchema): ProjectSchema {
    let themes = getThemes(project);
    let activeId = getActiveThemeId(project);

    if (!project.themes?.length && !project.theme) {
      themes = DEFAULT_THEME_PRESETS.map(cloneTheme);
      activeId = DEFAULT_LIGHT_THEME_ID;
    } else if (!themes.some((theme) => theme.id === activeId)) {
      activeId = themes[0]!.id;
    }

    return syncProjectThemes(project, themes, activeId);
  }

  export function setActiveTheme(project: ProjectSchema, themeId: ID): ProjectSchema {
    const themes = getThemes(project);
    if (!themes.some((theme) => theme.id === themeId)) {
      throw new Error(`Tema bulunamadı: ${themeId}`);
    }
    return syncProjectThemes(project, themes, themeId);
  }

  export function addTheme(
    project: ProjectSchema,
    theme: Theme,
    makeActive = false,
  ): ProjectSchema {
    const themes = [...getThemes(project), ThemeControllers.refreshVariables(theme)];
    const activeId = makeActive ? theme.id : getActiveThemeId(project);
    return syncProjectThemes(project, themes, activeId);
  }

  export function updateThemeInLibrary(
    project: ProjectSchema,
    themeId: ID,
    patch: Partial<Theme>,
  ): ProjectSchema {
    const themes = getThemes(project).map((theme) =>
      theme.id === themeId
        ? ThemeControllers.mergeTheme(theme, {
            ...patch,
            updatedAt: new Date().toISOString() as Timestamp,
          })
        : theme,
    );
    return syncProjectThemes(project, themes, getActiveThemeId(project));
  }

  export function duplicateTheme(
    project: ProjectSchema,
    themeId: ID,
    newName?: string,
  ): ProjectSchema {
    const source = getThemes(project).find((theme) => theme.id === themeId);
    if (!source) {
      throw new Error(`Tema bulunamadı: ${themeId}`);
    }

    const { id: _sourceId, createdAt: _c, updatedAt: _u, ...rest } = cloneTheme(source);
    const copy = ThemeControllers.create(
      generateThemeId(),
      newName ?? `${source.name} Kopya`,
      rest,
    );

    return addTheme(project, copy, false);
  }

  export function removeTheme(project: ProjectSchema, themeId: ID): ProjectSchema {
    const themes = getThemes(project);
    if (themes.length <= 1) {
      throw new Error("Son tema silinemez");
    }

    const filtered = themes.filter((theme) => theme.id !== themeId);
    const activeId = getActiveThemeId(project);
    const nextActive = activeId === themeId ? filtered[0]!.id : activeId;
    return syncProjectThemes(project, filtered, nextActive);
  }

  export function createFromPreset(
    project: ProjectSchema,
    preset: "light" | "dark" = "light",
    name?: string,
  ): ProjectSchema {
    const base = preset === "dark" ? DEFAULT_DARK_THEME : DEFAULT_LIGHT_THEME;
    const { id: _id, ...rest } = cloneTheme(base);
    const theme = ThemeControllers.create(generateThemeId(), name ?? `Yeni ${base.name}`, {
      ...rest,
      pairedThemeId: undefined,
      familyId: undefined,
    });
    return addTheme(project, theme, true);
  }

  export function listFamilies(
    themes: readonly Theme[] | ProjectSchema,
  ): ThemeFamilySummary[] {
    const list = Array.isArray(themes)
      ? themes
      : getThemes(themes as ProjectSchema);
    const byFamily = new Map<
      string,
      { name: string; swatch: string; light?: Theme; dark?: Theme }
    >();

    for (const theme of list) {
      const familyId = String(resolveFamilyId(theme));
      const entry = byFamily.get(familyId) ?? {
        name: theme.name,
        swatch: theme.swatch ?? theme.colors?.primary ?? "#2563eb",
        light: undefined as Theme | undefined,
        dark: undefined as Theme | undefined,
      };
      if (theme.mode === "dark") entry.dark = theme;
      else entry.light = theme;
      entry.name = theme.name || entry.name;
      entry.swatch = theme.swatch ?? theme.colors?.primary ?? entry.swatch;
      byFamily.set(familyId, entry);
    }

    const summaries: ThemeFamilySummary[] = [];
    for (const [id, entry] of byFamily) {
      const light = entry.light ?? entry.dark;
      const dark = entry.dark ?? entry.light;
      if (!light || !dark) continue;
      summaries.push({
        id: id as ID,
        name: entry.name,
        swatch: entry.swatch,
        lightThemeId: light.id,
        darkThemeId: dark.id,
      });
    }

    // Neutral önce
    summaries.sort((a, b) => {
      if (a.id === FAMILY_NEUTRAL_ID) return -1;
      if (b.id === FAMILY_NEUTRAL_ID) return 1;
      return a.name.localeCompare(b.name, "tr");
    });

    return summaries;
  }

  export function createFamily(
    project: ProjectSchema,
    options: { readonly name: string; readonly primary: string },
  ): ProjectSchema {
    const pair = generateThemeFamilyPair({
      name: options.name,
      primary: options.primary,
    });
    const themes = [
      ...getThemes(project),
      ThemeControllers.refreshVariables(pair.light),
      ThemeControllers.refreshVariables(pair.dark),
    ];
    return syncProjectThemes(project, themes, pair.light.id);
  }

  export function setActiveFamily(
    project: ProjectSchema,
    familyId: ID,
    mode: ThemeMode = "light",
  ): ProjectSchema {
    const families = listFamilies(project);
    const family = families.find((entry) => entry.id === familyId);
    if (!family) {
      throw new Error(`Tema ailesi bulunamadı: ${familyId}`);
    }

    if (mode === "dark") {
      return setActiveTheme(project, family.darkThemeId);
    }

    if (mode === "system") {
      let next = setActiveTheme(project, family.lightThemeId);
      next = updateThemeInLibrary(next, family.lightThemeId, {
        mode: "system",
        pairedThemeId: family.darkThemeId,
      });
      return next;
    }

    let next = setActiveTheme(project, family.lightThemeId);
    next = updateThemeInLibrary(next, family.lightThemeId, {
      mode: "light",
      pairedThemeId: family.darkThemeId,
    });
    return next;
  }

  export function duplicateFamily(
    project: ProjectSchema,
    familyId: ID,
    newName?: string,
  ): ProjectSchema {
    const family = listFamilies(project).find((entry) => entry.id === familyId);
    if (!family) {
      throw new Error(`Tema ailesi bulunamadı: ${familyId}`);
    }
    const themes = getThemes(project);
    const light = themes.find((t) => t.id === family.lightThemeId);
    const primary = light?.swatch ?? light?.colors?.primary ?? family.swatch;
    return createFamily(project, {
      name: newName ?? `${family.name} Kopya`,
      primary,
    });
  }

  export function removeFamily(project: ProjectSchema, familyId: ID): ProjectSchema {
    const families = listFamilies(project);
    if (families.length <= 1) {
      throw new Error("Son tema ailesi silinemez");
    }
    const family = families.find((entry) => entry.id === familyId);
    if (!family) {
      throw new Error(`Tema ailesi bulunamadı: ${familyId}`);
    }

    const removeIds = new Set([family.lightThemeId, family.darkThemeId]);
    const filtered = getThemes(project).filter((theme) => !removeIds.has(theme.id));
    if (!filtered.length) {
      throw new Error("Son tema ailesi silinemez");
    }

    const activeId = getActiveThemeId(project);
    const nextActive = removeIds.has(activeId) ? filtered[0]!.id : activeId;
    return syncProjectThemes(project, filtered, nextActive);
  }

  export function toLibrary(project: ProjectSchema): ThemeLibrary {
    return {
      themes: getThemes(project),
      activeThemeId: getActiveThemeId(project),
    };
  }
}
