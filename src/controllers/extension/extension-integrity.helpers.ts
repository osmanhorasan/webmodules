/**
 * @fileoverview Extension package integrity (stable content hash)
 * @module extension/integrity
 */
import type { ExtensionManifest, ExtensionPackage } from "../../modules/extension/index";

function fnv1aHex(data: string): string {
  const bytes = new TextEncoder().encode(data);
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]!;
    h = Math.imul(h, 16777619);
  }
  return `sha256-fnv1a:${(h >>> 0).toString(16).padStart(8, "0")}:${bytes.length}`;
}

function normalizeAssets(pkg: ExtensionPackage) {
  return (pkg.content?.assets ?? []).map((asset) => {
    if (asset.url?.startsWith("data:")) {
      return {
        ...asset,
        url: "[data-url]",
        path: asset.path ?? (`assets/${asset.id}` as typeof asset.path),
      };
    }
    return asset;
  });
}

/** Integrity hesabı için kanonik payload (unpack sonrası ile aynı şekil) */
export function buildIntegrityPayload(pkg: ExtensionPackage): string {
  const { integrity: _i, ...manifestRest } = pkg.manifest;
  return JSON.stringify({
    manifest: manifestRest,
    content: {
      components: pkg.content?.components ?? [],
      layouts: pkg.content?.layouts ?? [],
      themes: pkg.content?.themes ?? [],
      assets: normalizeAssets(pkg),
      apiEndpoints: pkg.content?.apiEndpoints ?? [],
      blocks: pkg.content?.blocks ?? [],
    },
    pluginSource: pkg.pluginSource ?? "",
    readme: pkg.readme ?? "",
  });
}

/** Sync integrity — pack / validate yolu için */
export function computeExtensionIntegritySync(pkg: ExtensionPackage): string {
  return fnv1aHex(buildIntegrityPayload(pkg));
}

export function withComputedIntegrity(pkg: ExtensionPackage): ExtensionPackage {
  const integrity = computeExtensionIntegritySync(pkg);
  const manifest: ExtensionManifest = { ...pkg.manifest, integrity };
  return { ...pkg, manifest };
}

export function verifyExtensionIntegrity(pkg: ExtensionPackage): {
  ok: boolean;
  expected?: string;
  actual?: string;
} {
  const expected = pkg.manifest.integrity;
  if (!expected) return { ok: true };
  const actual = computeExtensionIntegritySync(pkg);
  return { ok: actual === expected, expected, actual };
}

export async function computeExtensionIntegrity(
  pkg: ExtensionPackage,
): Promise<string> {
  return computeExtensionIntegritySync(pkg);
}
