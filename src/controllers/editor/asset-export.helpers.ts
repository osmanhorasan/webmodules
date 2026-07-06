/**
 * @fileoverview Statik export için asset keşfi, binary çözümleme ve URL rewrite
 * @module editor/asset-export
 */
import type { ID } from "../../modules/common/index";
import type { Asset } from "../../modules/asset/index";
import type { ProjectSchema } from "../../modules/project/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import { resolveAssetUrl } from "../asset/media-asset.helpers";
import { isExternalBlobRef } from "./project-asset-blob-storage.helpers";

const URL_ATTR_KEYS = ["src", "href", "poster"] as const;

const MIME_EXTENSIONS: Readonly<Record<string, string>> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/x-icon": ".ico",
  "text/css": ".css",
  "application/javascript": ".js",
  "text/javascript": ".js",
  "video/mp4": ".mp4",
  "audio/mpeg": ".mp3",
  "font/woff2": ".woff2",
  "font/woff": ".woff",
};

export interface AssetExportManifestEntry {
  readonly id: ID;
  readonly path: string;
}

export interface AssetExportBundle {
  readonly zipEntries: Record<string, Uint8Array>;
  readonly fileByAssetId: Map<ID, string>;
  readonly manifest: readonly AssetExportManifestEntry[];
}

export function assetRelativePrefix(htmlPath: string): string {
  const depth = htmlPath.split("/").length - 1;
  return depth === 0 ? "assets/" : `${"../".repeat(depth)}assets/`;
}

export function sanitizeAssetFileName(asset: Asset): string {
  let name = asset.name.trim() || String(asset.id);
  name = name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  if (!name) name = String(asset.id);

  if (!/\.\w{2,5}$/i.test(name) && asset.mimeType) {
    const ext = MIME_EXTENSIONS[asset.mimeType.toLowerCase()];
    if (ext) name += ext;
  }

  return name;
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  if (!dataUrl.startsWith("data:")) return null;

  const commaIndex = dataUrl.indexOf(",");
  if (commaIndex === -1) return null;

  const meta = dataUrl.slice(5, commaIndex).toLowerCase();
  const payload = dataUrl.slice(commaIndex + 1);

  try {
    if (meta.includes("base64")) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      return bytes;
    }

    return new TextEncoder().encode(decodeURIComponent(payload));
  } catch {
    return null;
  }
}

export function resolveAssetBytes(asset: Asset): Uint8Array | null {
  const source = resolveAssetUrl(asset);
  if (!source || typeof source !== "string") return null;
  if (isExternalBlobRef(source)) return null;
  if (source.startsWith("data:")) return dataUrlToUint8Array(source);
  return null;
}

function walkElements(
  nodes: readonly HTMLElementTypes[] | undefined,
  visit: (node: HTMLElementTypes) => void,
): void {
  for (const node of nodes ?? []) {
    visit(node);
    if (node.children?.length) walkElements(node.children, visit);
  }
}

export function collectUsedAssets(project: ProjectSchema): Asset[] {
  const assets = project.assets ?? [];
  const assetById = new Map(assets.map((asset) => [String(asset.id), asset]));
  const urlToAsset = new Map<string, Asset>();

  for (const asset of assets) {
    const url = resolveAssetUrl(asset);
    if (url) urlToAsset.set(url, asset);
  }

  const used = new Map<string, Asset>();
  const markAsset = (asset: Asset | undefined) => {
    if (asset) used.set(String(asset.id), asset);
  };

  for (const id of project.config?.globalStyleAssetIds ?? []) {
    markAsset(assetById.get(String(id)));
  }
  for (const id of project.config?.globalScriptAssetIds ?? []) {
    markAsset(assetById.get(String(id)));
  }

  const inspectNode = (node: HTMLElementTypes) => {
    const attrs = (node.attributes ?? {}) as Record<string, unknown>;
    const assetId = attrs["data-asset-id"];
    if (typeof assetId === "string") {
      markAsset(assetById.get(assetId));
    }

    for (const key of URL_ATTR_KEYS) {
      const value = attrs[key];
      if (typeof value !== "string" || !value) continue;
      const matched = urlToAsset.get(value);
      if (matched) {
        markAsset(matched);
        continue;
      }
      if (value.startsWith("data:")) {
        for (const asset of assets) {
          if (resolveAssetUrl(asset) === value) markAsset(asset);
        }
      }
    }
  };

  for (const page of project.pages ?? []) walkElements(page.content, inspectNode);
  for (const layout of project.layouts ?? []) walkElements([layout.structure], inspectNode);
  for (const component of project.components ?? []) walkElements([component.element], inspectNode);

  return [...used.values()];
}

function assignUniqueFileName(asset: Asset, usedNames: Set<string>): string {
  let fileName = sanitizeAssetFileName(asset);
  if (!usedNames.has(fileName)) {
    usedNames.add(fileName);
    return fileName;
  }

  const suffix = String(asset.id).slice(-6);
  let candidate = `${suffix}-${fileName}`;
  let counter = 1;
  while (usedNames.has(candidate)) {
    candidate = `${suffix}-${counter}-${fileName}`;
    counter += 1;
  }
  usedNames.add(candidate);
  return candidate;
}

export function prepareAssetExport(assets: readonly Asset[]): AssetExportBundle {
  const zipEntries: Record<string, Uint8Array> = {};
  const fileByAssetId = new Map<ID, string>();
  const manifest: AssetExportManifestEntry[] = [];
  const usedNames = new Set<string>();

  for (const asset of assets) {
    const bytes = resolveAssetBytes(asset);
    if (!bytes?.length) continue;

    const fileName = assignUniqueFileName(asset, usedNames);
    const zipPath = `assets/${fileName}`;
    zipEntries[zipPath] = bytes;
    fileByAssetId.set(asset.id, fileName);
    manifest.push({ id: asset.id, path: zipPath });
  }

  return { zipEntries, fileByAssetId, manifest };
}

export function buildUrlMapForPrefix(
  assets: readonly Asset[],
  fileByAssetId: Map<ID, string>,
  relativePrefix: string,
): Map<string, string> {
  const urlMap = new Map<string, string>();

  for (const asset of assets) {
    const fileName = fileByAssetId.get(asset.id);
    if (!fileName) continue;
    const publicPath = `${relativePrefix}${fileName}`;
    const source = resolveAssetUrl(asset);
    if (source) urlMap.set(source, publicPath);
  }

  return urlMap;
}

export function rewriteUrlsInText(text: string, urlMap: Map<string, string>): string {
  if (!urlMap.size) return text;

  const entries = [...urlMap.entries()].sort((left, right) => right[0].length - left[0].length);
  let result = text;
  for (const [from, to] of entries) {
    if (!from || from === to) continue;
    result = result.split(from).join(to);
  }
  return result;
}
