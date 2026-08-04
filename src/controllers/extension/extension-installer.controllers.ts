/**
 * @fileoverview Extension install / update / uninstall orchestrator
 * @module extension/installer
 */
import type { ProjectSchema } from "../../modules/project/index";
import type {
  ExtensionInstallOptions,
  ExtensionInstallResult,
  ExtensionPackage,
  ExtensionUninstallOptions,
  InstalledExtension,
} from "../../modules/extension/index";
import { validateExtensionPackage } from "./extension-validate.helpers";
import {
  buildExtensionPackageFromProject,
  mergeExtensionIntoProject,
  migrateProjectExtensions,
  purgeOrphanExtensionContent,
  removeExtensionOwnedContent,
} from "./extension-merge.helpers";
import { emitExtensionTelemetry } from "./extension-telemetry.helpers";
import { compareSemVer, parseSemVer } from "./extension-semver.helpers";
import type { ExtensionExportOptions } from "../../modules/extension/index";

export interface ExtensionInstallerHost {
  getProject(): ProjectSchema;
  commitProject(project: ProjectSchema): void;
  afterContentChanged?(): void;
}

function emptyResult(
  extensionId: string,
  version: string,
  errors: string[],
): ExtensionInstallResult {
  return {
    ok: false,
    extensionId,
    version,
    ownedIds: {},
    skippedIds: [],
    replacedIds: [],
    renamed: [],
    errors,
    warnings: [],
  };
}

export function listInstalledExtensions(
  project: ProjectSchema,
): readonly InstalledExtension[] {
  return migrateProjectExtensions(project).extensions ?? [];
}

export function installExtensionIntoHost(
  host: ExtensionInstallerHost,
  pkg: ExtensionPackage,
  options: ExtensionInstallOptions = {},
): ExtensionInstallResult {
  const project = purgeOrphanExtensionContent(
    migrateProjectExtensions(host.getProject()),
  );
  const installed = listInstalledExtensions(project);
  const validation = validateExtensionPackage(pkg, {
    installed,
    requireIntegrity: options.requireIntegrity !== false && Boolean(pkg.manifest.integrity),
  });

  if (!validation.ok) {
    emitExtensionTelemetry({
      type: "extension:failed",
      extensionId: pkg.manifest.id,
      version: pkg.manifest.version,
      source: options.source,
      message: validation.errors.join("; "),
    });
    return emptyResult(pkg.manifest.id, pkg.manifest.version, [
      ...validation.errors,
    ]);
  }

  const previous = installed.find((e) => e.id === pkg.manifest.id);
  if (previous && options.allowUpdate === false) {
    return emptyResult(pkg.manifest.id, pkg.manifest.version, [
      `Eklenti zaten kurulu: ${pkg.manifest.id}@${previous.version}`,
    ]);
  }

  if (previous) {
    const prevV = parseSemVer(previous.version);
    const nextV = parseSemVer(pkg.manifest.version);
    if (prevV && nextV && compareSemVer(nextV, prevV) < 0) {
      // downgrade allowed with warn via warnings later
    }
  }

  const conflict = options.conflict ?? "replace";

  const merged = mergeExtensionIntoProject(
    project,
    pkg.manifest,
    pkg.content ?? {},
    {
      conflict,
      source: options.source ?? "file",
      previous,
    },
  );

  host.commitProject(merged.project);
  host.afterContentChanged?.();

  const isUpdate = Boolean(previous);
  emitExtensionTelemetry({
    type: isUpdate ? "extension:updated" : "extension:installed",
    extensionId: pkg.manifest.id,
    version: pkg.manifest.version,
    source: options.source ?? "file",
  });

  return {
    ok: true,
    extensionId: pkg.manifest.id,
    version: pkg.manifest.version,
    ownedIds: merged.installed.ownedIds,
    skippedIds: merged.skippedIds,
    replacedIds: merged.replacedIds,
    renamed: merged.renamed,
    errors: [],
    warnings: [...validation.warnings],
  };
}

export function uninstallExtensionFromHost(
  host: ExtensionInstallerHost,
  extensionId: string,
  options: ExtensionUninstallOptions = {},
): { ok: boolean; errors: string[] } {
  const project = migrateProjectExtensions(host.getProject());
  const installed = listInstalledExtensions(project).find(
    (e) => e.id === extensionId,
  );
  if (!installed) {
    return { ok: false, errors: [`Kurulu eklenti yok: ${extensionId}`] };
  }

  const next = purgeOrphanExtensionContent(
    removeExtensionOwnedContent(
      project,
      installed,
      Boolean(options.keepContent),
    ),
  );
  host.commitProject(next);
  host.afterContentChanged?.();

  emitExtensionTelemetry({
    type: "extension:uninstalled",
    extensionId,
    version: installed.version,
    source: installed.source,
  });

  return { ok: true, errors: [] };
}

export function setExtensionEnabledOnHost(
  host: ExtensionInstallerHost,
  extensionId: string,
  enabled: boolean,
): { ok: boolean; errors: string[] } {
  const project = migrateProjectExtensions(host.getProject());
  const list = [...(project.extensions ?? [])];
  const idx = list.findIndex((e) => e.id === extensionId);
  if (idx < 0) {
    return { ok: false, errors: [`Kurulu eklenti yok: ${extensionId}`] };
  }
  list[idx] = { ...list[idx]!, enabled };
  host.commitProject({ ...project, extensions: list });
  emitExtensionTelemetry({
    type: enabled ? "extension:enabled" : "extension:disabled",
    extensionId,
    version: list[idx]!.version,
  });
  return { ok: true, errors: [] };
}

export function exportUiKitFromProject(
  project: ProjectSchema,
  options: ExtensionExportOptions,
): ExtensionPackage {
  return buildExtensionPackageFromProject(project, options);
}

export function purgeOrphanExtensionsOnHost(
  host: ExtensionInstallerHost,
): { changed: boolean } {
  const project = migrateProjectExtensions(host.getProject());
  const next = purgeOrphanExtensionContent(project);
  if (next === project) return { changed: false };
  host.commitProject(next);
  host.afterContentChanged?.();
  return { changed: true };
}

export namespace ExtensionInstallerController {
  export const install = installExtensionIntoHost;
  export const uninstall = uninstallExtensionFromHost;
  export const setEnabled = setExtensionEnabledOnHost;
  export const list = listInstalledExtensions;
  export const exportUiKit = exportUiKitFromProject;
  export const migrate = migrateProjectExtensions;
  export const purgeOrphans = purgeOrphanExtensionsOnHost;
}
