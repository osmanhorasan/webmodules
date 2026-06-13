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
    default:
      return {
        tag: "a",
        content: asset.name,
        attributes: { ...baseAttrs, href: url || "#" },
        children: [],
      };
  }
}

export function getMediaAttributeForTag(tag: string): string {
  return "src";
}
