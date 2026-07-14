/**
 * @fileoverview Proje CRUD yardımcıları (sayfa/klasör id üretimi)
 * @module editor/project-ops
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";

export function createPageId(prefix = "page"): ID {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}` as ID;
}

export function createFolderId(prefix = "folder"): ID {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}` as ID;
}

export function appendPageToProject(
  project: ProjectSchema,
  page: Page,
): ProjectSchema {
  const existing = project.pages ?? [];
  if (existing.some((entry) => entry.id === page.id)) {
    return project;
  }
  return { ...project, pages: [...existing, page] };
}

export function removePageFromProject(
  project: ProjectSchema,
  pageId: ID,
): ProjectSchema {
  const pages = (project.pages ?? []).filter((p) => p.id !== pageId);
  return { ...project, pages };
}

export function upsertPageFolder(
  project: ProjectSchema,
  folder: PageFolder,
): ProjectSchema {
  const folders = [...(project.pageFolders ?? [])];
  const index = folders.findIndex((f) => f.id === folder.id);
  if (index >= 0) {
    folders[index] = folder;
  } else {
    folders.push(folder);
  }
  return { ...project, pageFolders: folders };
}
