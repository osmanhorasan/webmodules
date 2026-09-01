/**
 * @fileoverview Tema kütüphanesi mutasyonları ve CSS çözümlemesi
 * @module editor/theme-ops
 */
import type { ID, Timestamp } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { Theme } from "../../modules/theme/index";
import { filterOutDisabledExtensionContent } from "../extension/extension-content-visibility.helpers";
import { ThemeControllers } from "../theme/theme.controllers";
import { ThemeLibraryController } from "../theme/theme-library.controllers";

export function cloneThemeSnapshot(theme: Theme): Theme {
  return JSON.parse(JSON.stringify(theme)) as Theme;
}

export function listVisibleThemes(project: ProjectSchema): Theme[] {
  return filterOutDisabledExtensionContent(
    ThemeLibraryController.getThemes(project),
    project,
  );
}

export function resolveThemeOrThrow(
  project: ProjectSchema,
  themeId?: ID,
): { theme: Theme; themeId: ID; themes: Theme[] } {
  const themes = ThemeLibraryController.getThemes(project);
  const targetThemeId =
    themeId ?? ThemeLibraryController.getActiveThemeId(project);
  const theme = themes.find((item) => item.id === targetThemeId);
  if (!theme) {
    throw new Error(`Theme bulunamadı: ${targetThemeId}`);
  }
  return { theme, themeId: targetThemeId, themes };
}

export function exportThemeCssFromProject(
  project: ProjectSchema,
  themeId?: ID,
): string {
  const { theme } = resolveThemeOrThrow(project, themeId);
  return ThemeControllers.toCss(theme);
}

export function applySetActiveTheme(
  project: ProjectSchema,
  themeId: ID,
): ProjectSchema {
  return ThemeLibraryController.setActiveTheme(project, themeId);
}

export function applySetActiveFamily(
  project: ProjectSchema,
  familyId: ID,
  mode: Theme["mode"] = "light",
): ProjectSchema {
  return ThemeLibraryController.setActiveFamily(project, familyId, mode ?? "light");
}

export function applyCreateThemeFamily(
  project: ProjectSchema,
  name: string,
  primary: string,
): ProjectSchema {
  return ThemeLibraryController.createFamily(project, { name, primary });
}

export function resolveThemeFamilyRemovalTarget(
  project: ProjectSchema,
  familyId?: ID,
): ID | undefined {
  if (familyId) return familyId;
  const active = ThemeLibraryController.getActiveTheme(project);
  return (
    active.familyId ?? ThemeLibraryController.listFamilies(project)[0]?.id
  );
}

export function applyRemoveThemeFamily(
  project: ProjectSchema,
  familyId: ID,
): ProjectSchema {
  return ThemeLibraryController.removeFamily(project, familyId);
}

export function applyAddTheme(
  project: ProjectSchema,
  theme: Theme,
  makeActive = false,
): { project: ProjectSchema; theme: Theme } {
  const normalized = ThemeControllers.refreshVariables(theme);
  return {
    project: ThemeLibraryController.addTheme(project, normalized, makeActive),
    theme: normalized,
  };
}

export function applyCreateThemeFromPreset(
  project: ProjectSchema,
  preset: "light" | "dark" = "light",
  name?: string,
): ProjectSchema {
  return ThemeLibraryController.createFromPreset(project, preset, name);
}

export function applyDuplicateTheme(
  project: ProjectSchema,
  themeId?: ID,
): ProjectSchema {
  const targetId =
    themeId ?? ThemeLibraryController.getActiveThemeId(project);
  return ThemeLibraryController.duplicateTheme(project, targetId);
}

export function applyRemoveTheme(
  project: ProjectSchema,
  themeId?: ID,
): { project: ProjectSchema; themeId: ID } {
  const targetId =
    themeId ?? ThemeLibraryController.getActiveThemeId(project);
  return {
    project: ThemeLibraryController.removeTheme(project, targetId),
    themeId: targetId,
  };
}

export function applyUpdateActiveTheme(
  project: ProjectSchema,
  updates: Partial<Theme>,
  now: Timestamp,
): { project: ProjectSchema; theme: Theme; themeId: ID } {
  const activeId = ThemeLibraryController.getActiveThemeId(project);
  const next = ThemeLibraryController.updateThemeInLibrary(project, activeId, {
    ...updates,
    updatedAt: now,
  });
  return {
    project: next,
    theme: ThemeLibraryController.getActiveTheme(next),
    themeId: activeId,
  };
}
