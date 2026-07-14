/**
 * @fileoverview Extension manifest doğrulama
 * @module extension/validate
 */
import type {
  ExtensionManifest,
  ExtensionPackage,
  ExtensionValidationResult,
  InstalledExtension,
} from "../../modules/extension/index";
import { parseSemVer, satisfiesSemVerRange } from "./extension-semver.helpers";
import { sanitizeExtensionId } from "./extension-id.helpers";
import { verifyExtensionIntegrity } from "./extension-integrity.helpers";

const WEBMODULES_VERSION = "2.0.0";

export function getWebmodulesPackageVersion(): string {
  return WEBMODULES_VERSION;
}

export function validateExtensionManifest(
  manifest: ExtensionManifest,
  options?: {
    readonly installed?: readonly InstalledExtension[];
    readonly webmodulesVersion?: string;
  },
): ExtensionValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!manifest || typeof manifest !== "object") {
    return { ok: false, errors: ["Manifest eksik"], warnings: [] };
  }

  const id = sanitizeExtensionId(manifest.id);
  if (!id) errors.push("manifest.id zorunlu");
  if (id && id !== manifest.id.trim().toLowerCase() && id !== manifest.id) {
    warnings.push(`manifest.id normalize edilecek: ${id}`);
  }

  if (!manifest.name?.trim()) errors.push("manifest.name zorunlu");
  if (!parseSemVer(manifest.version ?? "")) {
    errors.push("manifest.version geçerli semver olmalı (ör. 1.0.0)");
  }

  const kinds = new Set(["ui-kit", "plugin", "bundle"]);
  if (!kinds.has(manifest.kind)) {
    errors.push('manifest.kind "ui-kit" | "plugin" | "bundle" olmalı');
  }

  if (!manifest.contributes || typeof manifest.contributes !== "object") {
    errors.push("manifest.contributes zorunlu");
  }

  const engineRange = manifest.engines?.webmodules;
  const wmVersion = options?.webmodulesVersion ?? getWebmodulesPackageVersion();
  if (engineRange && !satisfiesSemVerRange(wmVersion, engineRange)) {
    errors.push(
      `engines.webmodules (${engineRange}) bu sürümle uyumsuz: ${wmVersion}`,
    );
  }

  if (
    manifest.minEditorVersion &&
    !satisfiesSemVerRange(wmVersion, `>=${manifest.minEditorVersion}`)
  ) {
    errors.push(
      `minEditorVersion ${manifest.minEditorVersion} karşılanmıyor (${wmVersion})`,
    );
  }

  for (const dep of manifest.dependencies ?? []) {
    if (!dep.id?.trim()) {
      errors.push("dependency.id eksik");
      continue;
    }
    const installed = options?.installed?.find((e) => e.id === dep.id);
    if (!installed) {
      errors.push(
        `Bağımlılık kurulu değil: ${dep.id}@${dep.version} (önce Keşfet’ten kurun)`,
      );
      continue;
    }
    if (!satisfiesSemVerRange(installed.version, dep.version)) {
      errors.push(
        `Bağımlılık sürümü uyumsuz: ${dep.id} (gerekli ${dep.version}, kurulu ${installed.version})`,
      );
    }
  }

  if (
    (manifest.kind === "plugin" || manifest.kind === "bundle") &&
    (manifest.contributes.panels ||
      manifest.contributes.toolbarActions ||
      manifest.contributes.hooks) &&
    !manifest.entry &&
    !manifest.permissions?.includes("panels") &&
    !manifest.permissions?.includes("hooks") &&
    !manifest.permissions?.includes("toolbar")
  ) {
    warnings.push(
      "Plugin contributes için permissions veya entry tanımlı değil",
    );
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function validateExtensionPackage(
  pkg: ExtensionPackage,
  options?: {
    readonly installed?: readonly InstalledExtension[];
    readonly webmodulesVersion?: string;
    readonly requireIntegrity?: boolean;
  },
): ExtensionValidationResult {
  const base = validateExtensionManifest(pkg.manifest, options);
  const errors = [...base.errors];
  const warnings = [...base.warnings];

  if (pkg.manifest.integrity) {
    const check = verifyExtensionIntegrity(pkg);
    if (!check.ok) {
      const msg = `integrity doğrulanamadı (beklenen ${check.expected}, gelen ${check.actual})`;
      // Eski/hatalı damgalı .wmkit’ler (özellikle style data-URL) kurulumu tamamen
      // kilitlemesin; registry gibi sıkı yollar requireIntegrity ile hata versin.
      if (options?.requireIntegrity) {
        errors.push(msg);
      } else {
        warnings.push(
          `${msg}. Paketi editörden yeniden dışa aktarmanız önerilir.`,
        );
      }
    }
  } else if (options?.requireIntegrity) {
    errors.push("manifest.integrity zorunlu");
  }

  const c = pkg.content ?? {};
  const contrib = pkg.manifest.contributes;
  const hasAnyContent = Boolean(
    c.components?.length ||
      c.layouts?.length ||
      c.themes?.length ||
      c.assets?.length ||
      c.apiEndpoints?.length ||
      c.blocks?.length ||
      pkg.activate ||
      pkg.pluginSource?.trim(),
  );

  if (!hasAnyContent) {
    errors.push("Paket içeriği boş (content veya activate gerekli)");
  }

  if (contrib.components && !c.components?.length) {
    warnings.push("contributes.components true ama components yok");
  }
  if (contrib.themes && !c.themes?.length) {
    warnings.push("contributes.themes true ama themes yok");
  }

  return { ok: errors.length === 0, errors, warnings };
}
