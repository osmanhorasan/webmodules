/**
 * @fileoverview Klasör yolu önekleri ve sayfa form kimliği
 * @module editor/folder-path
 */
import type { ID, Path } from "../../modules/common/index";
import type { Page, PageFolder } from "../../modules/page/index";
import type { Route } from "../../modules/route/index";
import {
  collectFolderAncestorNames,
  resolvePageTree,
  slugifyPathSegment,
} from "../page/page-tree.helpers";
import { uniquifyPageRoutePath } from "./page-sync.helpers";

export interface FolderPathPrefixes {
  readonly slugPrefix: string;
  readonly routePrefix: string;
}

export function resolveFolderPathPrefixes(
  project: {
    readonly pages?: readonly Page[];
    readonly pageFolders?: readonly PageFolder[];
    readonly pageTreeOrder?: readonly ID[];
  },
  folderId?: ID,
): FolderPathPrefixes {
  if (!folderId) {
    return { slugPrefix: "", routePrefix: "" };
  }
  const tree = resolvePageTree(project);
  const segments = collectFolderAncestorNames(folderId, tree.folders).map(
    (name) => slugifyPathSegment(name),
  );
  return {
    slugPrefix: segments.join("-"),
    routePrefix: segments.join("/"),
  };
}

export function derivePageSlug(title: string, slugPrefix: string): string {
  const trimmed = title.trim();
  if (!trimmed) return slugPrefix ? `${slugPrefix}-` : "";
  const leaf = slugifyPathSegment(trimmed);
  return slugPrefix ? `${slugPrefix}-${leaf}` : leaf;
}

export function derivePageRoute(title: string, routePrefix: string): string {
  const trimmed = title.trim();
  if (!trimmed) return routePrefix ? `/${routePrefix}/` : "";
  const leaf = slugifyPathSegment(trimmed);
  return routePrefix ? `/${routePrefix}/${leaf}` : `/${leaf}`;
}

export function canRemovePage(pages: readonly Page[] | undefined): boolean {
  return (pages?.length ?? 0) > 1;
}

export function parsePageIdentityForm(
  values: Record<string, unknown>,
  prefixes: FolderPathPrefixes,
  pages: readonly Page[],
  routes: readonly Route[],
  pageId?: ID,
): { title: string; name: string; route: Path } {
  const title = String(values.title ?? "").trim();
  const derivedSlug = derivePageSlug(title, prefixes.slugPrefix);
  const name =
    String(values.name ?? "").trim() ||
    derivedSlug.replace(/-$/, "") ||
    slugifyPathSegment(title);
  const desiredRoute =
    String(values.route ?? "").trim() ||
    derivePageRoute(title, prefixes.routePrefix) ||
    `/${name || "page"}`;
  const route = uniquifyPageRoutePath(desiredRoute, pages, routes, pageId);
  return { title, name, route };
}

export function parsePageToolbarEditForm(
  values: Record<string, unknown>,
): { title: string; name: string; route: Path } {
  return {
    title: String(values.title ?? "").trim(),
    name: String(values.name ?? "").trim(),
    route: String(values.route ?? "").trim() as Path,
  };
}
