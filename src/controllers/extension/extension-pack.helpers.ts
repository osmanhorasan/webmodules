/**
 * @fileoverview .wmkit pack/unpack (fflate)
 * @module extension/pack
 */
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import type {
  ExtensionContent,
  ExtensionManifest,
  ExtensionPackage,
} from "../../modules/extension/index";
import type { Asset } from "../../modules/asset/index";
import {
  decodeDataUrlToBytes,
  withComputedIntegrity,
} from "./extension-integrity.helpers";

function readJson<T>(files: Record<string, Uint8Array>, path: string): T | undefined {
  const bytes = files[path] ?? files[`/${path}`];
  if (!bytes) return undefined;
  try {
    return JSON.parse(strFromU8(bytes)) as T;
  } catch {
    return undefined;
  }
}

function normalizeZipPaths(
  files: Record<string, Uint8Array>,
): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  for (const [key, value] of Object.entries(files)) {
    const norm = key.replace(/^\.\//, "").replace(/\\/g, "/").replace(/^\//, "");
    out[norm] = value;
  }
  return out;
}

/**
 * data: URL asset'lerini zip girdilerine ayırır; content.assets pack formuna geçer.
 * Integrity bu form üzerinden hesaplanmalı (unpack sonrası data: geri gelse de digest aynı).
 */
function materializePackedAssets(
  assets: readonly Asset[] | undefined,
  files: Record<string, Uint8Array>,
): Asset[] {
  if (!assets?.length) return [];
  const index: Asset[] = [];
  for (const asset of assets) {
    const entryName = `content/assets/${asset.id}`;
    if (asset.url?.startsWith("data:")) {
      const raw = decodeDataUrlToBytes(asset.url);
      if (raw) {
        files[entryName] = raw;
        index.push({
          ...asset,
          url: undefined,
          path: (`assets/${asset.id}` as Asset["path"]),
          size: asset.size ?? raw.length,
        });
        continue;
      }
    }
    index.push(asset);
  }
  return index;
}

/** Bellekteki paketi .wmkit (zip) byte dizisine çevir */
export function packExtensionToWmkit(pkg: ExtensionPackage): Uint8Array {
  const files: Record<string, Uint8Array> = {};
  const packedAssets = materializePackedAssets(pkg.content?.assets, files);

  // Integrity: pack sonrası asset şekli + (unpack’te data: geri gelse de) aynı digest
  const forSeal: ExtensionPackage = {
    ...pkg,
    content: {
      ...pkg.content,
      assets: packedAssets.map((asset) => {
        const bin = files[`content/assets/${asset.id}`];
        if (!bin) return asset;
        // Geçici data: — canonicalizeAssetsForIntegrity contentDigest üretir
        let binary = "";
        for (let i = 0; i < bin.length; i++) {
          binary += String.fromCharCode(bin[i]!);
        }
        const mime = asset.mimeType || "application/octet-stream";
        return {
          ...asset,
          url: `data:${mime};base64,${btoa(binary)}`,
        };
      }),
    },
  };
  const sealed = withComputedIntegrity(forSeal);
  files["manifest.json"] = strToU8(JSON.stringify(sealed.manifest, null, 2));

  const content = {
    ...sealed.content,
    assets: packedAssets,
  };

  if (content.components?.length) {
    files["content/components.json"] = strToU8(
      JSON.stringify(content.components, null, 2),
    );
  }
  if (content.layouts?.length) {
    files["content/layouts.json"] = strToU8(
      JSON.stringify(content.layouts, null, 2),
    );
  }
  if (content.themes?.length) {
    files["content/themes.json"] = strToU8(
      JSON.stringify(content.themes, null, 2),
    );
  }
  if (content.apiEndpoints?.length) {
    files["content/api.json"] = strToU8(
      JSON.stringify(content.apiEndpoints, null, 2),
    );
  }
  if (content.blocks?.length) {
    files["content/blocks.json"] = strToU8(
      JSON.stringify(content.blocks, null, 2),
    );
  }

  if (packedAssets.length) {
    files["content/assets.json"] = strToU8(JSON.stringify(packedAssets, null, 2));
  }

  if (sealed.readme) {
    files["README.md"] = strToU8(sealed.readme);
  }
  if (sealed.iconBytes) {
    files["icon.png"] = sealed.iconBytes;
  }
  if (sealed.pluginSource) {
    files["plugin/index.js"] = strToU8(sealed.pluginSource);
  } else if (sealed.manifest.entry) {
    throw new Error(
      `Extension pack: manifest.entry (${sealed.manifest.entry}) var ama pluginSource yok — placeholder yazılmaz`,
    );
  }

  return zipSync(files, { level: 6 });
}

/** .wmkit / zip byte'larından ExtensionPackage üret */
export function unpackWmkit(bytes: ArrayBuffer | Uint8Array): ExtensionPackage {
  const input =
    bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const raw = unzipSync(input);
  const files = normalizeZipPaths(raw);

  const manifest = readJson<ExtensionManifest>(files, "manifest.json");
  if (!manifest) {
    throw new Error("Geçersiz .wmkit: manifest.json bulunamadı");
  }

  const components = readJson<ExtensionContent["components"]>(
    files,
    "content/components.json",
  );
  const layouts = readJson<ExtensionContent["layouts"]>(
    files,
    "content/layouts.json",
  );
  const themes = readJson<ExtensionContent["themes"]>(
    files,
    "content/themes.json",
  );
  const apiEndpoints = readJson<ExtensionContent["apiEndpoints"]>(
    files,
    "content/api.json",
  );
  const blocks = readJson<ExtensionContent["blocks"]>(
    files,
    "content/blocks.json",
  );

  let assets = readJson<Asset[]>(files, "content/assets.json") ?? [];
  assets = assets.map((asset) => {
    const bin = files[`content/assets/${asset.id}`];
    if (!bin) return asset;
    const mime = asset.mimeType || "application/octet-stream";
    let binary = "";
    for (let i = 0; i < bin.length; i++) {
      binary += String.fromCharCode(bin[i]!);
    }
    const dataUrl = `data:${mime};base64,${btoa(binary)}`;
    return { ...asset, url: dataUrl };
  });

  const readmeBytes = files["README.md"];
  const iconBytes = files["icon.png"];
  const pluginPath = (manifest.entry ?? "plugin/index.js").replace(/^\//, "");
  const pluginSourceBytes = files[pluginPath] ?? files["plugin/index.js"];

  return {
    manifest,
    content: {
      components: components ?? [],
      layouts: layouts ?? [],
      themes: themes ?? [],
      assets,
      apiEndpoints: apiEndpoints ?? [],
      blocks: blocks ?? [],
    },
    readme: readmeBytes ? strFromU8(readmeBytes) : undefined,
    iconBytes,
    pluginSource: pluginSourceBytes
      ? strFromU8(pluginSourceBytes)
      : undefined,
  };
}

export async function parseExtensionPackage(
  input: File | ArrayBuffer | Uint8Array | ExtensionPackage,
): Promise<ExtensionPackage> {
  if (input && typeof input === "object" && "manifest" in input) {
    return input as ExtensionPackage;
  }
  if (typeof File !== "undefined" && input instanceof File) {
    const buf = await input.arrayBuffer();
    return unpackWmkit(buf);
  }
  return unpackWmkit(input as ArrayBuffer | Uint8Array);
}

export function downloadWmkitBytes(
  bytes: Uint8Array,
  filename: string,
  doc: Document = document,
): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".wmkit") ? filename : `${filename}.wmkit`;
  doc.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
