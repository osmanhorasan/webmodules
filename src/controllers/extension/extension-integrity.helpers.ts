/**
 * @fileoverview Extension package integrity (SHA-256 content hash)
 * @module extension/integrity
 */
import type { Asset } from "../../modules/asset/index";
import type { ExtensionManifest, ExtensionPackage } from "../../modules/extension/index";
import { sha256DigestTag, sha256DigestTagFromString } from "./sha256.helpers";

/** Legacy FNV — yalnızca eski paketleri doğrulamak için */
function fnv1aFromBytes(bytes: Uint8Array): string {
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]!;
    h = Math.imul(h, 16777619);
  }
  return `sha256-fnv1a:${(h >>> 0).toString(16).padStart(8, "0")}:${bytes.length}`;
}

function fnv1aHex(data: string): string {
  return fnv1aFromBytes(new TextEncoder().encode(data));
}

/** data: URL → ham bayt (integrity / pack ortak) */
export function decodeDataUrlToBytes(url: string): Uint8Array | undefined {
  if (!url.startsWith("data:")) return undefined;
  const comma = url.indexOf(",");
  if (comma < 0) return undefined;
  const meta = url.slice(5, comma);
  const data = url.slice(comma + 1);
  try {
    if (meta.includes(";base64")) {
      const bin = atob(data);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new TextEncoder().encode(decodeURIComponent(data));
  } catch {
    return undefined;
  }
}

/**
 * Asset'leri pack/unpack sonrası aynı görünecek şekilde sadeleştir.
 * data: gövdesi url olarak tutulmaz; bayt özeti contentDigest olarak girer.
 */
export function canonicalizeAssetsForIntegrity(
  assets: readonly Asset[] | undefined,
): readonly Record<string, unknown>[] {
  return (assets ?? []).map((asset) => {
    const path = asset.path ?? (`assets/${asset.id}` as Asset["path"]);
    const remoteUrl =
      asset.url && !asset.url.startsWith("data:") ? asset.url : undefined;
    const dataBytes = asset.url?.startsWith("data:")
      ? decodeDataUrlToBytes(asset.url)
      : undefined;
    const contentDigest = dataBytes ? sha256DigestTag(dataBytes) : undefined;

    return {
      id: asset.id,
      name: asset.name,
      type: asset.type,
      path,
      size: asset.size ?? dataBytes?.length,
      mimeType: asset.mimeType,
      metadata: asset.metadata ?? undefined,
      createdAt: asset.createdAt,
      updatedAt: asset.updatedAt,
      ...(remoteUrl ? { url: remoteUrl } : {}),
      ...(contentDigest ? { contentDigest } : {}),
    };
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
      assets: canonicalizeAssetsForIntegrity(pkg.content?.assets),
      apiEndpoints: pkg.content?.apiEndpoints ?? [],
      blocks: pkg.content?.blocks ?? [],
    },
    pluginSource: pkg.pluginSource ?? "",
    readme: pkg.readme ?? "",
  });
}

/** Sync integrity — pack / validate yolu (SHA-256) */
export function computeExtensionIntegritySync(pkg: ExtensionPackage): string {
  return sha256DigestTagFromString(buildIntegrityPayload(pkg));
}

/** Eski FNV etiketi — yalnızca verify legacy */
export function computeExtensionIntegrityLegacyFnv(
  pkg: ExtensionPackage,
): string {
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

  const actual = expected.startsWith("sha256-fnv1a:")
    ? computeExtensionIntegrityLegacyFnv(pkg)
    : computeExtensionIntegritySync(pkg);

  return { ok: actual === expected, expected, actual };
}

export async function computeExtensionIntegrity(
  pkg: ExtensionPackage,
): Promise<string> {
  return computeExtensionIntegritySync(pkg);
}
