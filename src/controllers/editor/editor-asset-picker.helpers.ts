/**
 * @fileoverview Asset upload input ve medya picker bağları
 * @module editor/asset-picker
 */
import type { Asset, AssetType } from "../../modules/asset/index";
import {
  getAssetTypesForMediaTag,
  getMediaAttributeForTag,
} from "../asset/media-asset.helpers";

export function assetTypeFromMime(mimeType: string): AssetType {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType === "text/css" || mimeType.includes("style")) return "style";
  if (mimeType.includes("javascript") || mimeType.includes("script")) return "script";
  if (mimeType.includes("font")) return "font";
  if (mimeType.includes("icon")) return "icon";
  return "other";
}

export function createMultiFileUploadInput(options: {
  document: Document;
  accept?: string;
  onFiles: (files: File[]) => void | Promise<void>;
}): HTMLInputElement {
  const input = options.document.createElement("input");
  input.type = "file";
  input.multiple = true;
  if (options.accept) input.accept = options.accept;
  input.addEventListener("change", () => {
    if (!input.files) return;
    void options.onFiles(Array.from(input.files));
  });
  return input;
}

export function triggerMultiFileUpload(options: {
  document: Document;
  accept?: string;
  onFiles: (files: File[]) => void | Promise<void>;
}): HTMLInputElement {
  const input = createMultiFileUploadInput(options);
  input.click();
  return input;
}

export function mediaPickerAssetTypes(tag: string): readonly AssetType[] {
  return getAssetTypesForMediaTag(String(tag).toLowerCase());
}

export function resolveMediaPickerBind(
  tag: string,
  assetUrl: string | undefined,
): { attribute: string; url: string } | undefined {
  if (!assetUrl) return undefined;
  return {
    attribute: getMediaAttributeForTag(String(tag).toLowerCase()),
    url: assetUrl,
  };
}

export function isStyleAssetBlockedByTailwind(
  assetType: AssetType,
  containsDirectives: boolean,
): boolean {
  return assetType === "style" && containsDirectives;
}
