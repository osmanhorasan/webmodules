/**
 * @fileoverview Asset type definitions
 * @module asset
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
}

