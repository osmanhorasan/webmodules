/**
 * @fileoverview Extension content → ProjectSchema merge
 * @module extension/merge
 */
import type { ID, Timestamp } from "../../modules/common/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { Component } from "../../modules/component/index";
import type { Layout } from "../../modules/layout/index";
import type { Theme } from "../../modules/theme/index";
import type { Asset } from "../../modules/asset/index";
import type { APIEndpoint } from "../../modules/api/index";
import type {
  ExtensionConflictPolicy,
  ExtensionContent,
  ExtensionManifest,
  ExtensionOwnedIds,
  ExtensionPackage,
  ExtensionSource,
  InstalledExtension,
} from "../../modules/extension/index";
import {
  namespacedExtensionEntityId,
  renameExtensionEntityId,
} from "./extension-id.helpers";

export interface MergeExtensionResult {
  readonly project: ProjectSchema;
  readonly installed: InstalledExtension;
  readonly skippedIds: readonly string[];
  readonly replacedIds: readonly string[];
  readonly renamed: readonly { readonly from: string; readonly to: string }[];
  readonly idMap: Readonly<Record<string, ID>>;
}

function remapDeepIds<T>(value: T, idMap: Readonly<Record<string, ID>>): T {
  if (value == null) return value;
  if (typeof value === "string") {
    return (idMap[value] ?? value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => remapDeepIds(item, idMap)) as T;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = remapDeepIds(v, idMap);
    }
    return out as T;
  }
  return value;
}

function resolveTargetId(
  manifestId: string,
  localId: ID,
  existingIds: ReadonlySet<string>,
  conflict: ExtensionConflictPolicy,
  meta: {
    skipped: string[];
    replaced: string[];
    renamed: { from: string; to: string }[];
  },
): ID | null {
  // Her eklenti içeriği `ext:<kit>:<localId>` altında yaşar.
  // Projedeki ham id'lerle (kullanıcı component'leri) çakışmaz → modal gerekmez.
  const preferred = namespacedExtensionEntityId(manifestId, localId);

  if (!existingIds.has(preferred)) {
    return preferred;
  }

  // Aynı namespaced id zaten var → güncelleme / politika
  if (conflict === "skip") {
    meta.skipped.push(String(localId));
    return null;
  }

  if (conflict === "replace") {
    meta.replaced.push(preferred);
    return preferred;
  }

  // rename — nadir kenar durum
  let next = renameExtensionEntityId(preferred, `-copy`);
  let n = 2;
  while (existingIds.has(next)) {
    next = renameExtensionEntityId(preferred, `-copy${n}`);
    n += 1;
  }
  meta.renamed.push({ from: preferred, to: next });
  return next;
}

function stampProvenance<T extends { extensionId?: string; extensionVersion?: string }>(
  entity: T,
  manifest: ExtensionManifest,
): T {
  return {
    ...entity,
    extensionId: manifest.id,
    extensionVersion: manifest.version,
  };
}

export function mergeExtensionIntoProject(
  project: ProjectSchema,
  manifest: ExtensionManifest,
  content: ExtensionContent,
  options: {
    readonly conflict?: ExtensionConflictPolicy;
    readonly source?: ExtensionSource;
    readonly previous?: InstalledExtension;
  } = {},
): MergeExtensionResult {
  const conflict = options.conflict ?? "skip";
  const source = options.source ?? "file";
  const idMap: Record<string, ID> = {};
  const skipped: string[] = [];
  const replaced: string[] = [];
  const renamed: { from: string; to: string }[] = [];
  const meta = { skipped, replaced, renamed };

  const existingComponentIds = new Set(
    (project.components ?? []).map((c) => String(c.id)),
  );
  const existingLayoutIds = new Set(
    (project.layouts ?? []).map((l) => String(l.id)),
  );
  const existingThemeIds = new Set(
    (project.themes ?? []).map((t) => String(t.id)),
  );
  const existingAssetIds = new Set(
    (project.assets ?? []).map((a) => String(a.id)),
  );
  const existingEndpointIds = new Set(
    (project.api?.endpoints ?? []).map((e) => String(e.id)),
  );

  // Önce id haritasını çıkar
  for (const c of content.components ?? []) {
    const next = resolveTargetId(
      manifest.id,
      c.id,
      existingComponentIds,
      conflict,
      meta,
    );
    if (next) {
      idMap[String(c.id)] = next;
      existingComponentIds.add(next);
    }
  }
  for (const l of content.layouts ?? []) {
    const next = resolveTargetId(
      manifest.id,
      l.id,
      existingLayoutIds,
      conflict,
      meta,
    );
    if (next) {
      idMap[String(l.id)] = next;
      existingLayoutIds.add(next);
    }
  }
  for (const t of content.themes ?? []) {
    const next = resolveTargetId(
      manifest.id,
      t.id,
      existingThemeIds,
      conflict,
      meta,
    );
    if (next) {
      idMap[String(t.id)] = next;
      existingThemeIds.add(next);
    }
  }
  for (const a of content.assets ?? []) {
    const next = resolveTargetId(
      manifest.id,
      a.id,
      existingAssetIds,
      conflict,
      meta,
    );
    if (next) {
      idMap[String(a.id)] = next;
      existingAssetIds.add(next);
    }
  }
  for (const e of content.apiEndpoints ?? []) {
    const next = resolveTargetId(
      manifest.id,
      e.id,
      existingEndpointIds,
      conflict,
      meta,
    );
    if (next) {
      idMap[String(e.id)] = next;
      existingEndpointIds.add(next);
    }
  }

  const owned: {
    components: ID[];
    layouts: ID[];
    themes: ID[];
    assets: ID[];
    apiEndpoints: ID[];
    blocks: ID[];
  } = {
    components: [],
    layouts: [],
    themes: [],
    assets: [],
    apiEndpoints: [],
    blocks: [],
  };

  const upsert = <T extends { id: ID }>(
    list: readonly T[] | undefined,
    items: T[],
    conflictMode: ExtensionConflictPolicy,
  ): T[] => {
    const map = new Map((list ?? []).map((item) => [String(item.id), item]));
    for (const item of items) {
      const key = String(item.id);
      if (map.has(key) && conflictMode === "skip") continue;
      map.set(key, item);
    }
    return [...map.values()];
  };

  const nextComponents: Component[] = [];
  for (const c of content.components ?? []) {
    const target = idMap[String(c.id)];
    if (!target) continue;
    const remapped = remapDeepIds(
      stampProvenance({ ...c, id: target }, manifest),
      idMap,
    );
    nextComponents.push(remapped);
    owned.components.push(target);
  }

  const nextLayouts: Layout[] = [];
  for (const l of content.layouts ?? []) {
    const target = idMap[String(l.id)];
    if (!target) continue;
    nextLayouts.push(
      remapDeepIds(stampProvenance({ ...l, id: target }, manifest), idMap),
    );
    owned.layouts.push(target);
  }

  const nextThemes: Theme[] = [];
  for (const t of content.themes ?? []) {
    const target = idMap[String(t.id)];
    if (!target) continue;
    const withIds = {
      ...t,
      id: target,
      pairedThemeId: t.pairedThemeId
        ? (idMap[String(t.pairedThemeId)] ?? t.pairedThemeId)
        : t.pairedThemeId,
      familyId: t.familyId,
    };
    nextThemes.push(stampProvenance(withIds, manifest));
    owned.themes.push(target);
  }

  const nextAssets: Asset[] = [];
  for (const a of content.assets ?? []) {
    const target = idMap[String(a.id)];
    if (!target) continue;
    nextAssets.push(stampProvenance({ ...a, id: target }, manifest));
    owned.assets.push(target);
  }

  const nextEndpoints: APIEndpoint[] = [];
  for (const e of content.apiEndpoints ?? []) {
    const target = idMap[String(e.id)];
    if (!target) continue;
    nextEndpoints.push(stampProvenance({ ...e, id: target }, manifest));
    owned.apiEndpoints.push(target);
  }

  for (const b of content.blocks ?? []) {
    owned.blocks.push(String(b.id) as ID);
  }

  // Önceki kurulumdan kalan owned'ları replace modunda temizle
  let baseComponents = project.components ?? [];
  let baseLayouts = project.layouts ?? [];
  let baseThemes = project.themes ?? [];
  let baseAssets = project.assets ?? [];
  let baseEndpoints = project.api?.endpoints ?? [];

  if (options.previous && conflict === "replace") {
    const prev = options.previous.ownedIds;
    const drop = (ids: readonly ID[] | undefined) => new Set(ids ?? []);
    const dropC = drop(prev.components);
    const dropL = drop(prev.layouts);
    const dropT = drop(prev.themes);
    const dropA = drop(prev.assets);
    const dropE = drop(prev.apiEndpoints);
    baseComponents = baseComponents.filter((c) => !dropC.has(c.id));
    baseLayouts = baseLayouts.filter((l) => !dropL.has(l.id));
    baseThemes = baseThemes.filter((t) => !dropT.has(t.id));
    baseAssets = baseAssets.filter((a) => !dropA.has(a.id));
    baseEndpoints = baseEndpoints.filter((e) => !dropE.has(e.id));
  }

  const now = new Date().toISOString() as Timestamp;
  const installed: InstalledExtension = {
    id: manifest.id,
    version: manifest.version,
    kind: manifest.kind,
    name: manifest.name,
    installedAt: options.previous?.installedAt ?? now,
    updatedAt: now,
    source,
    enabled: options.previous?.enabled ?? true,
    ownedIds: owned as ExtensionOwnedIds,
    permissions: manifest.permissions,
  };

  const extensions = [
    ...(project.extensions ?? []).filter((e) => e.id !== manifest.id),
    installed,
  ];

  const nextProject: ProjectSchema = {
    ...project,
    components: upsert(baseComponents, nextComponents, conflict),
    layouts: upsert(baseLayouts, nextLayouts, conflict),
    themes: upsert(baseThemes, nextThemes, conflict),
    assets: upsert(baseAssets, nextAssets, conflict),
    api: {
      ...(project.api ?? {}),
      endpoints: upsert(baseEndpoints, nextEndpoints, conflict),
    },
    extensions,
  };

  return {
    project: nextProject,
    installed,
    skippedIds: skipped,
    replacedIds: replaced,
    renamed,
    idMap,
  };
}

export function removeExtensionOwnedContent(
  project: ProjectSchema,
  installed: InstalledExtension,
  keepContent: boolean,
): ProjectSchema {
  const extensions = (project.extensions ?? []).filter(
    (e) => e.id !== installed.id,
  );
  const extId = installed.id;

  if (keepContent) {
    // İçerik kalsın: provenance'ı temizle ki yetim purge silmesin
    const detach = <T extends { extensionId?: string; extensionVersion?: string }>(
      item: T,
    ): T => {
      if (item.extensionId !== extId) return item;
      const { extensionId: _e, extensionVersion: _v, ...rest } = item;
      return rest as T;
    };
    return {
      ...project,
      components: (project.components ?? []).map(detach),
      layouts: (project.layouts ?? []).map(detach),
      themes: (project.themes ?? []).map(detach),
      assets: (project.assets ?? []).map(detach),
      api: project.api
        ? {
            ...project.api,
            endpoints: (project.api.endpoints ?? []).map(detach),
          }
        : project.api,
      extensions,
    };
  }

  const drop = (ids: readonly ID[] | undefined) => new Set((ids ?? []).map(String));
  const dc = drop(installed.ownedIds.components);
  const dl = drop(installed.ownedIds.layouts);
  const dt = drop(installed.ownedIds.themes);
  const da = drop(installed.ownedIds.assets);
  const de = drop(installed.ownedIds.apiEndpoints);

  /** ownedIds + extensionId provenance (yarım kalmış / rename kopyaları dahil) */
  const ownedByExt = <T extends { id: ID; extensionId?: string }>(
    item: T,
    idSet: Set<string>,
  ): boolean => idSet.has(String(item.id)) || item.extensionId === extId;

  return {
    ...project,
    components: (project.components ?? []).filter((c) => !ownedByExt(c, dc)),
    layouts: (project.layouts ?? []).filter((l) => !ownedByExt(l, dl)),
    themes: (project.themes ?? []).filter((t) => !ownedByExt(t, dt)),
    assets: (project.assets ?? []).filter((a) => !ownedByExt(a, da)),
    api: project.api
      ? {
          ...project.api,
          endpoints: (project.api.endpoints ?? []).filter(
            (e) => !ownedByExt(e, de),
          ),
        }
      : project.api,
    extensions,
  };
}

export function migrateProjectExtensions(
  project: ProjectSchema,
): ProjectSchema {
  if (project.extensions) return project;
  return { ...project, extensions: [] };
}

/**
 * Kurulu olmayan eklentilere ait (extensionId'li) yetim içerikleri temizler.
 * Eski keepContent=true kaldırmalarda / yarım uninstall'larda panoya kalan parçalar için.
 */
export function purgeOrphanExtensionContent(
  project: ProjectSchema,
): ProjectSchema {
  const known = new Set((project.extensions ?? []).map((e) => e.id));
  const isOrphan = (extensionId?: string): boolean =>
    Boolean(extensionId && !known.has(extensionId));

  const components = (project.components ?? []).filter(
    (c) => !isOrphan(c.extensionId),
  );
  const layouts = (project.layouts ?? []).filter((l) => !isOrphan(l.extensionId));
  const themes = (project.themes ?? []).filter((t) => !isOrphan(t.extensionId));
  const assets = (project.assets ?? []).filter((a) => !isOrphan(a.extensionId));
  const endpoints = (project.api?.endpoints ?? []).filter(
    (e) => !isOrphan(e.extensionId),
  );

  const changed =
    components.length !== (project.components ?? []).length ||
    layouts.length !== (project.layouts ?? []).length ||
    themes.length !== (project.themes ?? []).length ||
    assets.length !== (project.assets ?? []).length ||
    endpoints.length !== (project.api?.endpoints ?? []).length;

  if (!changed) return project;

  return {
    ...project,
    components,
    layouts,
    themes,
    assets,
    api: project.api
      ? { ...project.api, endpoints }
      : project.api,
  };
}

export function buildExtensionPackageFromProject(
  project: ProjectSchema,
  options: {
    readonly id: string;
    readonly name: string;
    readonly version: string;
    readonly kind?: ExtensionManifest["kind"];
    readonly description?: string;
    readonly author?: string;
    readonly license?: string;
    readonly componentIds?: readonly ID[];
    readonly layoutIds?: readonly ID[];
    readonly themeIds?: readonly ID[];
    readonly assetIds?: readonly ID[];
    readonly apiEndpointIds?: readonly ID[];
  },
): ExtensionPackage {
  const pick = <T extends { id: ID }>(
    list: readonly T[] | undefined,
    ids: readonly ID[] | undefined,
  ): T[] => {
    if (!list?.length) return [];
    // undefined = hepsi; [] = hiçbiri (seçimli export)
    if (ids === undefined) return [...list];
    const set = new Set(ids.map(String));
    return list.filter((item) => set.has(String(item.id)));
  };

  const components = pick(project.components, options.componentIds);
  const layouts = pick(project.layouts, options.layoutIds);
  const themes = pick(project.themes, options.themeIds);
  const assets = pick(project.assets, options.assetIds);
  const apiEndpoints = pick(project.api?.endpoints, options.apiEndpointIds);

  const manifest: ExtensionManifest = {
    id: options.id,
    name: options.name,
    version: options.version,
    kind: options.kind ?? "ui-kit",
    description: options.description,
    author: options.author,
    license: options.license ?? "MIT",
    engines: { webmodules: "^2.0.0" },
    contributes: {
      components: components.length > 0,
      layouts: layouts.length > 0,
      themes: themes.length > 0,
      assets: assets.length > 0,
      api: apiEndpoints.length > 0,
    },
  };

  return {
    manifest,
    content: { components, layouts, themes, assets, apiEndpoints },
  };
}
