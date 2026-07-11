/**
 * @fileoverview Proje CRUD yardımcıları (sayfa/klasör id üretimi)
 * @module editor/project-ops
 */
import type { ID } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";
import type { ProjectSchema } from "../../modules/project/index";

export function createPageId(prefix = "page"): ID {
  return `${prefix}-${Date.now().toString(36)}` as ID;
}

export function createFolderId(prefix = "folder"): ID {
  return `${prefix}-${Date.now().toString(36)}` as ID;
}

export function appendPageToProject(
  project: ProjectSchema,
  page: Page,
): ProjectSchema {
  const pages = [...(project.pages ?? []), page];
  return { ...project, pages };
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
