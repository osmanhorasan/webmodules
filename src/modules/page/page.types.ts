/**
 * @fileoverview Sayfa tip tanımları
 * @module page
 *
 * Ne iş yapar?
 * `Page`, `PageMeta` ve `SEOConfig` ile sayfa içeriği, meta ve SEO bilgilerini modeller.
 *
 * Nerede kullanılır?
 * - modules/project
 * - controllers/page
 * - controllers/editor
 * - controllers/render
 * - controllers/builder
 */
import type { ID, Timestamp, Path } from "../common/index";
import type { HTMLElementTypes } from "../html/index";

export interface PageMeta {
  readonly title?: string;
  readonly description?: string;
  readonly keywords?: readonly string[];
  readonly ogImage?: string;
  readonly canonical?: string;
  readonly author?: string;
  readonly publishedTime?: Timestamp;
  readonly modifiedTime?: Timestamp;
}

export interface SEOConfig {
  readonly robots?: string;
  readonly sitemap?: boolean;
  readonly priority?: number;
  readonly changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
}

/** Sayfa listesinde gruplama için klasör */
export interface PageFolder {
  readonly id: ID;
  readonly name: string;
  readonly childOrder: readonly ID[];
  readonly collapsed?: boolean;
}

export interface Page {
  readonly id: ID;
  readonly name: string;
  readonly title: string;
  readonly description?: string;
  readonly route: Path;
  readonly layout?: ID;
  readonly content: readonly HTMLElementTypes[];
  readonly meta?: PageMeta;
  readonly styles?: readonly string[];
  readonly scripts?: readonly string[];
  readonly assets?: readonly ID[];
  readonly components?: readonly ID[];
  readonly seo?: SEOConfig;
  readonly published?: boolean;
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
  readonly publishedAt?: Timestamp;
}

