/**
 * @fileoverview Project type definitions
 * @module project
 */

import type { ID, Timestamp, Path } from "../common/index";
import type { Theme } from "../theme/index";
import type { Asset } from "../asset/index";
import type { Component } from "../component/index";
import type { Layout } from "../layout/index";
import type { Page } from "../page/index";
import type { Route } from "../route/index";
import type { Navigation } from "../navigation/index";
import type { ProjectAPI } from "../api/index";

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
}

export interface ProjectSchema {
  readonly metadata: ProjectMetadata;
  readonly theme?: Theme;
  readonly assets?: readonly Asset[];
  readonly components?: readonly Component[];
  readonly layouts?: readonly Layout[];
  readonly pages?: readonly Page[];
  readonly routes?: readonly Route[];
  readonly navigations?: readonly Navigation[];
  readonly api?: ProjectAPI;
  readonly config?: ProjectConfig;
}
