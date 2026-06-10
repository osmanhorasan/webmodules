/**
 * @fileoverview Proje builder tip tanımları
 * @module builder
 *
 * Ne iş yapar?
 * Builder state, operasyon, validasyon kapsamı, import/export ve build pipeline tiplerini tanımlar. `DEFAULT_BUILDER_VALIDATION_SCOPE` sabitini içerir.
 *
 * Nerede kullanılır?
 * - controllers/builder/builder.controllers.ts
 */
import type { ID, Timestamp } from "../common/index";
import type { APIEndpoint, ProjectAPI } from "../api/index";
import type { Theme } from "../theme/index";
import type { Asset } from "../asset/index";
import type { Component } from "../component/index";
import type { Layout } from "../layout/index";
import type { Page } from "../page/index";
import type { Route } from "../route/index";
import type { Navigation } from "../navigation/index";
import type {
  ProjectConfig,
  ProjectMetadata,
  ProjectSchema,
} from "../project/index";
import type { ValidationResult } from "../validation/index";

/** Builder'ın yönettiği proje domain'leri */
export type BuilderEntityType =
  | "metadata"
  | "config"
  | "theme"
  | "asset"
  | "component"
  | "layout"
  | "page"
  | "route"
  | "navigation"
  | "api"
  | "apiEndpoint";

/** Builder üzerinde yapılabilecek işlemler */
export type BuilderOperation =
  | "create"
  | "update"
  | "remove"
  | "reorder"
  | "duplicate"
  | "import"
  | "export";

/** Build yaşam döngüsü aşamaları */
export type BuildPhase =
  | "idle"
  | "validating"
  | "normalizing"
  | "resolving"
  | "linking"
  | "serializing"
  | "completed"
  | "failed";

export type BuildStatus = "pending" | "running" | "completed" | "failed";

export type BuilderImportSource = "json" | "storage" | "api" | "clipboard";

export type BuilderExportTarget =
  | "project"
  | "page"
  | "component"
  | "layout"
  | "api"
  | "apiEndpoint";

/** Entity tipine göre domain model eşlemesi */
export interface BuilderEntityMap {
  readonly metadata: ProjectMetadata;
  readonly config: ProjectConfig;
  readonly theme: Theme;
  readonly asset: Asset;
  readonly component: Component;
  readonly layout: Layout;
  readonly page: Page;
  readonly route: Route;
  readonly navigation: Navigation;
  readonly api: ProjectAPI;
  readonly apiEndpoint: APIEndpoint;
}

/** Builder çalışma zamanı state — ProjectSchema ile uyumlu koleksiyonlar */
export interface BuilderState {
  readonly metadata: ProjectMetadata;
  readonly config?: ProjectConfig;
  readonly theme?: Theme;
  readonly assets: readonly Asset[];
  readonly components: readonly Component[];
  readonly layouts: readonly Layout[];
  readonly pages: readonly Page[];
  readonly routes: readonly Route[];
  readonly navigations: readonly Navigation[];
  readonly api?: ProjectAPI;
}

/** Builder başlatma / seed seçenekleri */
export interface BuilderInitOptions {
  readonly metadata: ProjectMetadata;
  readonly config?: ProjectConfig;
  readonly theme?: Theme;
  readonly assets?: readonly Asset[];
  readonly components?: readonly Component[];
  readonly layouts?: readonly Layout[];
  readonly pages?: readonly Page[];
  readonly routes?: readonly Route[];
  readonly navigations?: readonly Navigation[];
  readonly api?: ProjectAPI;
}

/** Builder davranış ayarları */
export interface BuilderConfig {
  readonly strictValidation?: boolean;
  readonly autoNormalize?: boolean;
  readonly resolveCrossReferences?: boolean;
  readonly generateMissingIds?: boolean;
  readonly defaultLayoutId?: ID;
  readonly defaultThemeId?: ID;
}

/** Aktif builder bağlamı (seçim + odak) */
export interface BuilderContext {
  readonly activePageId?: ID;
  readonly activeLayoutId?: ID;
  readonly activeRouteId?: ID;
  readonly activeNavigationId?: ID;
  readonly activeApiEndpointId?: ID;
  readonly selection?: BuilderEntityRef;
}

export interface BuilderEntityRef {
  readonly type: BuilderEntityType;
  readonly id: ID;
}

/** History / undo için tek bir değişiklik kaydı */
export interface BuilderPatch<T = unknown> {
  readonly operation: BuilderOperation;
  readonly entity: BuilderEntityType;
  readonly entityId?: ID;
  readonly fieldPath?: string;
  readonly before?: T;
  readonly after?: T;
  readonly timestamp?: Timestamp;
}

/** Builder state anlık görüntüsü */
export interface BuilderSnapshot {
  readonly id: ID;
  readonly label?: string;
  readonly state: BuilderState;
  readonly context?: BuilderContext;
  readonly createdAt: Timestamp;
}

/** Build çıktısı seçenekleri */
export interface BuildOptions {
  readonly validate?: boolean;
  readonly normalizeRoutes?: boolean;
  readonly resolveLayouts?: boolean;
  readonly includeDraftPages?: boolean;
  readonly stripTimestamps?: boolean;
  readonly stripInternalFields?: boolean;
}

export interface BuildError {
  readonly entity: BuilderEntityType;
  readonly entityId?: ID;
  readonly field?: string;
  readonly message: string;
  readonly code: string;
}

/** Build pipeline sonucu */
export interface BuildResult {
  readonly status: BuildStatus;
  readonly phase: BuildPhase;
  readonly project: ProjectSchema;
  readonly validation?: ValidationResult;
  readonly errors?: readonly BuildError[];
  readonly warnings?: readonly string[];
  readonly duration?: number;
}

/** Hangi domain'lerin doğrulanacağını belirler */
export interface BuilderValidationScope {
  readonly metadata?: boolean;
  readonly config?: boolean;
  readonly theme?: boolean;
  readonly assets?: boolean;
  readonly components?: boolean;
  readonly layouts?: boolean;
  readonly pages?: boolean;
  readonly routes?: boolean;
  readonly navigations?: boolean;
  readonly api?: boolean;
  readonly apiEndpoints?: boolean;
  readonly crossReferences?: boolean;
}

export const DEFAULT_BUILDER_VALIDATION_SCOPE: BuilderValidationScope = {
  metadata: true,
  config: true,
  theme: true,
  assets: true,
  components: true,
  layouts: true,
  pages: true,
  routes: true,
  navigations: true,
  api: true,
  apiEndpoints: true,
  crossReferences: true,
};

export interface BuilderValidationResult {
  readonly valid: boolean;
  readonly scope: BuilderValidationScope;
  readonly errors: readonly BuildError[];
  readonly warnings: readonly string[];
}

/** ID ile hızlı erişim için normalize edilmiş koleksiyonlar */
export interface BuilderCollections {
  readonly assets: Readonly<Record<ID, Asset>>;
  readonly components: Readonly<Record<ID, Component>>;
  readonly layouts: Readonly<Record<ID, Layout>>;
  readonly pages: Readonly<Record<ID, Page>>;
  readonly routes: Readonly<Record<ID, Route>>;
  readonly navigations: Readonly<Record<ID, Navigation>>;
  readonly apiEndpoints: Readonly<Record<ID, APIEndpoint>>;
}

/** Entity ekleme / güncelleme payload'ları */
export type BuilderEntityInput<T extends BuilderEntityType> =
  BuilderEntityMap[T];

export interface BuilderCreatePayload<T extends BuilderEntityType> {
  readonly entity: T;
  readonly data: BuilderEntityInput<T>;
}

export interface BuilderUpdatePayload<T extends BuilderEntityType> {
  readonly entity: T;
  readonly id: ID;
  readonly patch: Partial<BuilderEntityInput<T>>;
}

export interface BuilderRemovePayload {
  readonly entity: BuilderEntityType;
  readonly id: ID;
}

/** Import / export işlem tipleri */
export interface BuilderImportOptions {
  readonly source: BuilderImportSource;
  readonly merge?: boolean;
  readonly validate?: boolean;
  readonly scope?: BuilderValidationScope;
}

export interface BuilderImportResult {
  readonly success: boolean;
  readonly state?: BuilderState;
  readonly validation?: BuilderValidationResult;
  readonly errors?: readonly BuildError[];
}

export interface BuilderExportOptions {
  readonly target: BuilderExportTarget;
  readonly entityId?: ID;
  readonly pretty?: boolean;
  readonly includeMetadata?: boolean;
}

export interface BuilderExportResult {
  readonly target: BuilderExportTarget;
  readonly format: "json";
  readonly payload: string;
  readonly entityId?: ID;
}

/** BuilderState → ProjectSchema dönüşüm imzası (controller implementasyonu için) */
export interface BuilderProjectAdapter {
  readonly toProject: (state: BuilderState, options?: BuildOptions) => BuildResult;
  readonly fromProject: (project: ProjectSchema) => BuilderState;
}
