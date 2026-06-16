/**
 * @fileoverview Medya elementleri ve asset kütüphanesi yardımcıları
 * @module asset/media-asset
 */
import type { Asset, AssetType } from "../../modules/asset/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { ID } from "../../modules/common/index";

const MEDIA_TAGS = new Set(["img", "video", "audio"]);

const MEDIA_BLOCK_IDS = new Set(["block-img", "block-video"]);

export function isMediaTag(tag: string): boolean {
  return MEDIA_TAGS.has(tag.toLowerCase());
}

export function isMediaBlockId(blockId?: ID | null): boolean {
  return blockId != null && MEDIA_BLOCK_IDS.has(String(blockId));
}

export function shouldPromptMediaAsset(
  element: HTMLElementTypes,
  blockId?: ID | null,
  blockCategory?: string,
): boolean {
  const tag = String(element.tag).toLowerCase();
  if (isMediaTag(tag)) return true;
  if (blockCategory === "media") return true;
  return isMediaBlockId(blockId);
}

export function getAssetTypesForMediaTag(tag: string): readonly AssetType[] {
  switch (tag.toLowerCase()) {
    case "img":
      return ["image", "icon"];
    case "video":
      return ["video"];
    case "audio":
      return ["audio"];
    default:
      return ["image", "video", "audio"];
  }
}

export function getAssetTypesForAttributePath(
  tag: string,
  path: string,
): readonly AssetType[] {
  if (path === "attributes.src") {
    return getAssetTypesForMediaTag(tag);
  }
  return ["image", "video", "audio", "document", "other"];
}

export function resolveAssetUrl(asset: Asset): string | undefined {
  return asset.url ?? asset.path;
}

function resolveScriptType(asset: Asset): string {
  if (asset.mimeType?.includes("javascript") || asset.mimeType?.includes("ecmascript")) {
    return asset.mimeType;
  }
  if (asset.name.toLowerCase().endsWith(".mjs")) return "module";
  return "text/javascript";
}

export function createElementFromAsset(asset: Asset): HTMLElementTypes {
  const url = resolveAssetUrl(asset) ?? "";
  const alt = asset.metadata?.alt ?? asset.name;
  const baseAttrs = { "data-asset-id": asset.id };

  switch (asset.type) {
    case "image":
    case "icon":
      return {
        tag: "img",
        attributes: { ...baseAttrs, src: url, alt },
        children: [],
      };
    case "video":
      return {
        tag: "video",
        attributes: { ...baseAttrs, src: url, controls: true },
        children: [],
      };
    case "audio":
      return {
        tag: "audio",
        attributes: { ...baseAttrs, src: url, controls: true },
        children: [],
      };
    case "script":
      return {
        tag: "script",
        attributes: {
          ...baseAttrs,
          src: url,
          type: resolveScriptType(asset),
          "data-wm-asset-label": asset.name,
        },
        children: [],
      };
    case "style":
      return {
        tag: "link",
        attributes: {
          ...baseAttrs,
          rel: "stylesheet",
          href: url,
          "data-wm-asset-label": asset.name,
        },
        children: [],
      };
    case "font":
      return {
        tag: "link",
        attributes: {
          ...baseAttrs,
          rel: "preload",
          as: "font",
          href: url,
          crossorigin: "anonymous",
          type: asset.mimeType || undefined,
          "data-wm-asset-label": asset.name,
        },
        children: [],
      };
    case "document":
      return {
        tag: "a",
        content: asset.name,
        attributes: {
          ...baseAttrs,
          href: url || "#",
          download: asset.name,
          target: "_blank",
          rel: "noopener noreferrer",
        },
        children: [],
      };
    default:
      return {
        tag: "a",
        content: asset.name,
        attributes: {
          ...baseAttrs,
          href: url || "#",
          target: "_blank",
          rel: "noopener noreferrer",
        },
        children: [],
      };
  }
}

export function getMediaAttributeForTag(tag: string): string {
  return "src";
}
