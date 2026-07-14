/**
 * @fileoverview Medya/dosya varlık tip tanımları
 * @module asset
 *
 * Ne iş yapar?
 * Görsel, font, script gibi proje varlıklarını `Asset`, `AssetType` ve `AssetMetadata` ile modeller.
 *
 * Nerede kullanılır?
 * - modules/project
 * - modules/builder
 * - controllers/asset
 * - controllers/editor
 * - controllers/guards
 */
import type { ID, Timestamp, Path } from "../common/index";

export type AssetType = "image" | "style" | "script" | "font" | "icon" | "video" | "audio" | "document" | "other";

export interface AssetMetadata {
  readonly width?: number;
  readonly height?: number;
  readonly duration?: number;
  readonly alt?: string;
  readonly description?: string;
  readonly format?: string;
  readonly quality?: number;
  /** Proje genelinde canvas ve önizlemeye uygulanır (style / script asset) */
  readonly applyGlobally?: boolean;
}

export interface Asset {
  readonly id: ID;
  readonly name: string;
  readonly type: AssetType;
  readonly path: Path;
  readonly url?: string;
  readonly size?: number;
  readonly mimeType?: string;
  readonly metadata?: AssetMetadata;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
  readonly version?: string;
  /** Kurulu eklenti / UI kit kaynağı */
  readonly extensionId?: string;
  readonly extensionVersion?: string;
}

