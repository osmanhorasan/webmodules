/**
 * @fileoverview Asset oluşturma ve doğrulama yardımcıları
 * @module asset/utils
 *
 * Ne iş yapar?
 * `AssetControllers.create` ve `validate` ile medya varlıkları oluşturulur ve doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/project
 * - controllers/builder
 * - controllers/asset/index.ts
 */
import type { ID, Path } from "../../modules/common/index";
import type { Asset, AssetType } from "../../modules/asset/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

const ASSET_TYPES: readonly AssetType[] = [
  "image",
  "style",
  "script",
  "font",
  "icon",
  "video",
  "audio",
  "document",
  "other",
];

export namespace AssetControllers {
  export function create(
    id: ID,
    name: string,
    type: AssetType,
    path: Path,
    options?: Partial<Asset>,
  ): Asset {
    return {
      id,
      name,
      type,
      path,
      ...options,
    };
  }

  export function validate(asset: Asset): ValidationResult {
    const errors: ValidationError[] = [];

    if (!asset.id)
      errors.push({
        field: "id",
        message: "Asset ID is required",
        code: "REQUIRED",
      });
    if (!asset.name)
      errors.push({
        field: "name",
        message: "Asset name is required",
        code: "REQUIRED",
      });
    if (!asset.type)
      errors.push({
        field: "type",
        message: "Asset type is required",
        code: "REQUIRED",
      });
    else if (!ASSET_TYPES.includes(asset.type))
      errors.push({
        field: "type",
        message: "Asset type is invalid",
        code: "INVALID",
      });
    if (!asset.path)
      errors.push({
        field: "path",
        message: "Asset path is required",
        code: "REQUIRED",
      });
    if (asset.size !== undefined && asset.size < 0)
      errors.push({
        field: "size",
        message: "Asset size cannot be negative",
        code: "INVALID",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createAsset(
  id: ID,
  name: string,
  type: AssetType,
  path: Path,
  options?: Partial<Asset>,
): Asset {
  return AssetControllers.create(id, name, type, path, options);
}
