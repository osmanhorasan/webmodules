/**
 * @fileoverview Proje kök şema tip tanımları.
 * @module project
 *
 * Ne iş yapar?
 * `ProjectSchema` ile sayfa, bileşen, layout, route, asset, navigation, tema ve API
 * koleksiyonlarını tek proje modelinde birleştirir. `ProjectMetadata` ve `ProjectConfig` dahildir.
 *
 * Nerede kullanılır?
 * - `controllers/editor`, `controllers/project`, `controllers/builder` — proje yönetimi
 * - `modules/builder`, `modules/legacy` — builder state ve eski format dönüşümü
 * - `src/index.ts` — paket dışına export
 */

import type { ID, Timestamp, Path } from "../common/index";
import type { Theme } from "../theme/index";
import type { Asset } from "../asset/index";
import type { Component } from "../component/index";
import type { Layout } from "../layout/index";
import type { Page, PageFolder } from "../page/index";
import type { Route } from "../route/index";
import type { Navigation } from "../navigation/index";
import type { ProjectAPI } from "../api/index";
import type { InstalledExtension } from "../extension/index";

export interface ProjectMetadata {
  readonly name: string;
  readonly version: string;
  readonly description?: string;
  readonly author?: string;
  readonly license?: string;
  readonly repository?: string;
  readonly homepage?: string;
  readonly keywords?: readonly string[];
  readonly createdAt?: Timestamp;
  readonly updatedAt?: Timestamp;
}

export interface ProjectConfig {
  readonly defaultLayout?: ID;
  readonly defaultTheme?: ID;
  readonly defaultRoute?: Path;
  readonly apiBaseUrl?: string;
  readonly enableAnalytics?: boolean;
  readonly enablePWA?: boolean;
  readonly languages?: readonly string[];
  readonly defaultLanguage?: string;
  readonly enableDarkMode?: boolean;
  readonly enableRTL?: boolean;
  readonly maxUploadSize?: number;
  readonly allowedFileTypes?: readonly string[];
  /** Canvas ve önizlemede enjekte edilecek global CSS asset kimlikleri */
  readonly globalStyleAssetIds?: readonly ID[];
  /** Canvas ve önizlemede enjekte edilecek global script asset kimlikleri */
  readonly globalScriptAssetIds?: readonly ID[];
}

export interface ProjectSchema {
  readonly metadata: ProjectMetadata;
  /** Aktif tema — themes koleksiyonu ile senkron tutulur */
  readonly theme?: Theme;
  /** Proje tema kütüphanesi */
  readonly themes?: readonly Theme[];
  readonly assets?: readonly Asset[];
  readonly components?: readonly Component[];
  readonly layouts?: readonly Layout[];
  readonly pages?: readonly Page[];
  /** Kök seviye sayfa/klasör sırası */
  readonly pageTreeOrder?: readonly ID[];
  /** Sayfa klasörleri */
  readonly pageFolders?: readonly PageFolder[];
  readonly routes?: readonly Route[];
  readonly navigations?: readonly Navigation[];
  readonly api?: ProjectAPI;
  readonly config?: ProjectConfig;
  /** Kurulu eklentiler / UI kit’ler (provenance + versiyon) */
  readonly extensions?: readonly InstalledExtension[];
}
