/**
 * @fileoverview Proje builder controller'ları
 * @module builder/controllers
 *
 * Ne iş yapar?
 * `BuilderControllers` (state, validasyon, import/export) ve fluent `ProjectBuilder` sınıfı ile proje inşaat pipeline'ını yönetir.
 *
 * Nerede kullanılır?
 * - controllers/builder/index.ts
 * - src/index.ts
 */
import type { ID, Timestamp } from "../../modules/common/index";
import type { APIEndpoint, ProjectAPI } from "../../modules/api/index";
import type { Asset } from "../../modules/asset/index";
import type { Component } from "../../modules/component/index";
import type { Layout } from "../../modules/layout/index";
import type { Page } from "../../modules/page/index";
import type { Route } from "../../modules/route/index";
import type { Navigation } from "../../modules/navigation/index";
import type { Theme } from "../../modules/theme/index";
import type {
  BuildError,
  BuildOptions,
  BuildPhase,
  BuildResult,
  BuilderCollections,
  BuilderConfig,
  BuilderExportOptions,
  BuilderExportResult,
  BuilderImportOptions,
  BuilderImportResult,
  BuilderInitOptions,
  BuilderState,
  BuilderValidationResult,
  BuilderValidationScope,
} from "../../modules/builder/index";
import { DEFAULT_BUILDER_VALIDATION_SCOPE } from "../../modules/builder/index";
import type {
  ProjectConfig,
  ProjectMetadata,
  ProjectSchema,
} from "../../modules/project/index";
import type { ValidationError } from "../../modules/validation/index";
import { ApiControllers } from "../api/index";
import { AssetControllers } from "../asset/index";
import { ComponentControllers } from "../component/index";
import { LayoutControllers } from "../layout/index";
import { NavigationControllers } from "../navigation/index";
import { PageControllers } from "../page/index";
import { ProjectControllers } from "../project/index";
import { RouteControllers } from "../route/index";
import { ThemeControllers } from "../theme/index";

function nowTimestamp(): Timestamp {
  return new Date().toISOString() as Timestamp;
}

function createId(prefix = "id"): ID {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProjectSchema(value: unknown): value is ProjectSchema {
  return (
    isObject(value) &&
    isObject(value.metadata) &&
    typeof value.metadata.name === "string" &&
    typeof value.metadata.version === "string"
  );
}

function upsertById<T extends { id: ID }>(items: readonly T[], item: T): T[] {
  const index = items.findIndex((entry) => entry.id === item.id);
  if (index === -1) return [...items, item];
  return items.map((entry, entryIndex) =>
    entryIndex === index ? { ...entry, ...item } : entry,
  );
}

function removeById<T extends { id: ID }>(items: readonly T[], id: ID): T[] {
  return items.filter((entry) => entry.id !== id);
}

function patchById<T extends { id: ID }>(
  items: readonly T[],
  id: ID,
  patch: Partial<T>,
): T[] {
  return items.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry));
}

function indexById<T extends { id: ID }>(
  items: readonly T[],
): Readonly<Record<ID, T>> {
  return Object.fromEntries(items.map((item) => [item.id, item]));
}

function toBuildError(
  entity: BuildError["entity"],
  error: ValidationError,
  entityId?: ID,
): BuildError {
  return {
    entity,
    entityId,
    field: error.field,
    message: error.message,
    code: error.code,
  };
}

export namespace BuilderControllers {
  export function createEmptyState(
    name: string,
    version: string,
    options?: Omit<BuilderInitOptions, "metadata">,
  ): BuilderState {
    return {
      metadata: ProjectControllers.createMetadata(name, version),
      config: options?.config,
      theme: options?.theme,
      assets: options?.assets ?? [],
      components: options?.components ?? [],
      layouts: options?.layouts ?? [],
      pages: options?.pages ?? [],
      routes: options?.routes ?? [],
      navigations: options?.navigations ?? [],
      api: options?.api,
    };
  }

  export function fromProject(project: ProjectSchema): BuilderState {
    return {
      metadata: project.metadata,
      config: project.config,
      theme: project.theme,
      assets: project.assets ?? [],
      components: project.components ?? [],
      layouts: project.layouts ?? [],
      pages: project.pages ?? [],
      routes: project.routes ?? [],
      navigations: project.navigations ?? [],
      api: project.api,
    };
  }

  export function toProject(
    state: BuilderState,
    options?: BuildOptions,
  ): ProjectSchema {
    let pages = state.pages;
    if (options?.includeDraftPages === false) {
      pages = pages.filter((page) => page.published !== false);
    }

    return {
      metadata: state.metadata,
      config: state.config,
      theme: state.theme,
      assets: state.assets.length ? state.assets : undefined,
      components: state.components.length ? state.components : undefined,
      layouts: state.layouts.length ? state.layouts : undefined,
      pages: pages.length ? pages : undefined,
      routes: state.routes.length ? state.routes : undefined,
      navigations: state.navigations.length ? state.navigations : undefined,
      api: state.api,
    };
  }

  export function toCollections(state: BuilderState): BuilderCollections {
    return {
      assets: indexById(state.assets),
      components: indexById(state.components),
      layouts: indexById(state.layouts),
      pages: indexById(state.pages),
      routes: indexById(state.routes),
      navigations: indexById(state.navigations),
      apiEndpoints: indexById(state.api?.endpoints ?? []),
    };
  }

  export function validateCrossReferences(state: BuilderState): BuildError[] {
    const errors: BuildError[] = [];
    const collections = toCollections(state);

    for (const page of state.pages) {
      if (page.layout && !collections.layouts[page.layout]) {
        errors.push({
          entity: "page",
          entityId: page.id,
          field: "layout",
          message: `Layout "${page.layout}" not found`,
          code: "NOT_FOUND",
        });
      }

      page.components?.forEach((componentId) => {
        if (!collections.components[componentId]) {
          errors.push({
            entity: "page",
            entityId: page.id,
            field: "components",
            message: `Component "${componentId}" not found`,
            code: "NOT_FOUND",
          });
        }
      });
    }

    for (const route of state.routes) {
      if (route.page && !collections.pages[route.page]) {
        errors.push({
          entity: "route",
          entityId: route.id,
          field: "page",
          message: `Page "${route.page}" not found`,
          code: "NOT_FOUND",
        });
      }
      if (route.layout && !collections.layouts[route.layout]) {
        errors.push({
          entity: "route",
          entityId: route.id,
          field: "layout",
          message: `Layout "${route.layout}" not found`,
          code: "NOT_FOUND",
        });
      }
    }

    return errors;
  }

  export function validate(
    state: BuilderState,
    scope: BuilderValidationScope = DEFAULT_BUILDER_VALIDATION_SCOPE,
  ): BuilderValidationResult {
    const errors: BuildError[] = [];
    const warnings: string[] = [];

    if (scope.metadata) {
      const result = ProjectControllers.validateMetadata(state.metadata);
      result.errors.forEach((error) => {
        errors.push(toBuildError("metadata", error));
      });
    }

    if (scope.theme && state.theme) {
      ThemeControllers.validate(state.theme).errors.forEach((error) => {
        errors.push(toBuildError("theme", error, state.theme?.id));
      });
    }

    if (scope.assets) {
      state.assets.forEach((asset) => {
        AssetControllers.validate(asset).errors.forEach((error) => {
          errors.push(toBuildError("asset", error, asset.id));
        });
      });
    }

    if (scope.components) {
      state.components.forEach((component) => {
        ComponentControllers.validate(component).errors.forEach((error) => {
          errors.push(toBuildError("component", error, component.id));
        });
      });
    }

    if (scope.layouts) {
      state.layouts.forEach((layout) => {
        LayoutControllers.validate(layout).errors.forEach((error) => {
          errors.push(toBuildError("layout", error, layout.id));
        });
      });
    }

    if (scope.pages) {
      state.pages.forEach((page) => {
        PageControllers.validate(page).errors.forEach((error) => {
          errors.push(toBuildError("page", error, page.id));
        });
      });
    }

    if (scope.routes) {
      state.routes.forEach((route) => {
        RouteControllers.validate(route).errors.forEach((error) => {
          errors.push(toBuildError("route", error, route.id));
        });
      });
    }

    if (scope.navigations) {
      state.navigations.forEach((navigation) => {
        NavigationControllers.validate(navigation).errors.forEach((error) => {
          errors.push(toBuildError("navigation", error, navigation.id));
        });
      });
    }

    if (scope.api && state.api) {
      ApiControllers.validateProjectApi(state.api).errors.forEach((error) => {
        errors.push(toBuildError("api", error, state.api?.id));
      });
    }

    if (scope.apiEndpoints) {
      state.api?.endpoints?.forEach((endpoint) => {
        ApiControllers.validateEndpoint(endpoint).errors.forEach((error) => {
          errors.push(toBuildError("apiEndpoint", error, endpoint.id));
        });
      });
    }

    if (scope.crossReferences) {
      errors.push(...validateCrossReferences(state));
    }

    if (
      state.pages.length === 0 &&
      state.components.length === 0 &&
      state.routes.length === 0
    ) {
      warnings.push("Project has no pages, components, or routes");
    }

    return {
      valid: errors.length === 0,
      scope,
      errors,
      warnings,
    };
  }

  export function build(
    state: BuilderState,
    options: BuildOptions = {},
  ): BuildResult {
    const start = Date.now();
    let phase: BuildPhase = "serializing";

    if (options.validate) {
      phase = "validating";
      const validation = validate(state);
      if (!validation.valid) {
        return {
          status: "failed",
          phase: "failed",
          project: toProject(state, options),
          errors: validation.errors,
          warnings: validation.warnings,
          duration: Date.now() - start,
        };
      }
    }

    if (options.normalizeRoutes) {
      phase = "normalizing";
    }

    phase = "completed";
    const project = toProject(state, options);
    const projectValidation = options.validate
      ? ProjectControllers.validate(project)
      : undefined;

    return {
      status: projectValidation?.valid === false ? "failed" : "completed",
      phase: projectValidation?.valid === false ? "failed" : phase,
      project,
      validation: projectValidation,
      duration: Date.now() - start,
    };
  }

  export function exportState(
    state: BuilderState,
    options: BuilderExportOptions,
  ): BuilderExportResult {
    const pretty = options.pretty ?? true;
    const space = pretty ? 2 : undefined;

    switch (options.target) {
      case "project":
        return {
          target: "project",
          format: "json",
          payload: JSON.stringify(toProject(state), null, space),
        };
      case "page": {
        const page = state.pages.find((item) => item.id === options.entityId);
        return {
          target: "page",
          format: "json",
          entityId: options.entityId,
          payload: JSON.stringify(page ?? null, null, space),
        };
      }
      case "component": {
        const component = state.components.find((item) => item.id === options.entityId);
        return {
          target: "component",
          format: "json",
          entityId: options.entityId,
          payload: JSON.stringify(component ?? null, null, space),
        };
      }
      case "layout": {
        const layout = state.layouts.find((item) => item.id === options.entityId);
        return {
          target: "layout",
          format: "json",
          entityId: options.entityId,
          payload: JSON.stringify(layout ?? null, null, space),
        };
      }
      case "api":
        return {
          target: "api",
          format: "json",
          payload: JSON.stringify(state.api ?? null, null, space),
        };
      case "apiEndpoint": {
        const endpoint = state.api?.endpoints?.find(
          (item) => item.id === options.entityId,
        );
        return {
          target: "apiEndpoint",
          format: "json",
          entityId: options.entityId,
          payload: JSON.stringify(endpoint ?? null, null, space),
        };
      }
      default:
        return {
          target: options.target,
          format: "json",
          payload: JSON.stringify(toProject(state), null, space),
        };
    }
  }

  export function importProject(
    json: string,
    options: BuilderImportOptions = { source: "json" },
  ): BuilderImportResult {
    try {
      const parsed: unknown = JSON.parse(json);
      if (!isProjectSchema(parsed)) {
        return {
          success: false,
          errors: [
            {
              entity: "metadata",
              message: "Invalid project JSON",
              code: "INVALID",
            },
          ],
        };
      }

      const state = fromProject(parsed);
      const validation = options.validate
        ? validate(state, options.scope)
        : undefined;

      if (validation && !validation.valid) {
        return { success: false, validation, errors: validation.errors };
      }

      return { success: true, state, validation };
    } catch {
      return {
        success: false,
        errors: [
          {
            entity: "metadata",
            message: "JSON parse failed",
            code: "INVALID",
          },
        ],
      };
    }
  }
}

export class ProjectBuilder {
  private state: BuilderState;
  private readonly config: BuilderConfig;

  private constructor(state: BuilderState, config: BuilderConfig = {}) {
    this.state = state;
    this.config = config;
  }

  static create(
    name: string,
    version: string,
    options?: BuilderInitOptions & { builderConfig?: BuilderConfig },
  ): ProjectBuilder {
    return new ProjectBuilder(
      BuilderControllers.createEmptyState(name, version, options),
      options?.builderConfig,
    );
  }

  static fromProject(project: ProjectSchema): ProjectBuilder {
    return new ProjectBuilder(BuilderControllers.fromProject(project));
  }

  static fromState(state: BuilderState, config?: BuilderConfig): ProjectBuilder {
    return new ProjectBuilder(state, config);
  }

  getState(): BuilderState {
    return this.state;
  }

  clone(): ProjectBuilder {
    return ProjectBuilder.fromState(
      JSON.parse(JSON.stringify(this.state)) as BuilderState,
      this.config,
    );
  }

  setMetadata(metadata: ProjectMetadata): this {
    this.state = { ...this.state, metadata };
    return this;
  }

  setConfig(config: ProjectConfig): this {
    this.state = { ...this.state, config };
    return this;
  }

  setTheme(theme: Theme): this {
    this.state = { ...this.state, theme };
    return this;
  }

  setApi(api: ProjectAPI): this {
    this.state = { ...this.state, api };
    return this;
  }

  addAsset(asset: Asset): this {
    this.state = { ...this.state, assets: upsertById(this.state.assets, asset) };
    return this;
  }

  removeAsset(id: ID): this {
    this.state = { ...this.state, assets: removeById(this.state.assets, id) };
    return this;
  }

  addComponent(component: Component): this {
    this.state = {
      ...this.state,
      components: upsertById(this.state.components, component),
    };
    return this;
  }

  removeComponent(id: ID): this {
    this.state = {
      ...this.state,
      components: removeById(this.state.components, id),
    };
    return this;
  }

  addLayout(layout: Layout): this {
    this.state = { ...this.state, layouts: upsertById(this.state.layouts, layout) };
    return this;
  }

  removeLayout(id: ID): this {
    this.state = { ...this.state, layouts: removeById(this.state.layouts, id) };
    return this;
  }

  addPage(page: Page): this {
    this.state = { ...this.state, pages: upsertById(this.state.pages, page) };
    return this;
  }

  updatePage(id: ID, patch: Partial<Page>): this {
    this.state = {
      ...this.state,
      pages: patchById(this.state.pages, id, patch),
    };
    return this;
  }

  removePage(id: ID): this {
    this.state = { ...this.state, pages: removeById(this.state.pages, id) };
    return this;
  }

  addRoute(route: Route): this {
    this.state = { ...this.state, routes: upsertById(this.state.routes, route) };
    return this;
  }

  removeRoute(id: ID): this {
    this.state = { ...this.state, routes: removeById(this.state.routes, id) };
    return this;
  }

  addNavigation(navigation: Navigation): this {
    this.state = {
      ...this.state,
      navigations: upsertById(this.state.navigations, navigation),
    };
    return this;
  }

  removeNavigation(id: ID): this {
    this.state = {
      ...this.state,
      navigations: removeById(this.state.navigations, id),
    };
    return this;
  }

  addApiEndpoint(endpoint: APIEndpoint): this {
    const api = this.state.api ?? { endpoints: [] };
    this.state = {
      ...this.state,
      api: {
        ...api,
        endpoints: upsertById(api.endpoints ?? [], endpoint),
      },
    };
    return this;
  }

  updateApiEndpoint(id: ID, patch: Partial<APIEndpoint>): this {
    const api = this.state.api;
    if (!api) return this;

    this.state = {
      ...this.state,
      api: {
        ...api,
        endpoints: patchById(api.endpoints ?? [], id, patch),
      },
    };
    return this;
  }

  removeApiEndpoint(id: ID): this {
    const api = this.state.api;
    if (!api) return this;

    this.state = {
      ...this.state,
      api: {
        ...api,
        endpoints: removeById(api.endpoints ?? [], id),
      },
    };
    return this;
  }

  toCollections(): BuilderCollections {
    return BuilderControllers.toCollections(this.state);
  }

  validate(scope?: BuilderValidationScope): BuilderValidationResult {
    return BuilderControllers.validate(this.state, scope);
  }

  toProject(options?: BuildOptions): ProjectSchema {
    return BuilderControllers.toProject(this.state, options);
  }

  build(options?: BuildOptions): BuildResult {
    return BuilderControllers.build(this.state, options);
  }

  exportJSON(options: BuilderExportOptions): BuilderExportResult {
    return BuilderControllers.exportState(this.state, options);
  }

  importJSON(json: string, options?: BuilderImportOptions): BuilderImportResult {
    const result = BuilderControllers.importProject(json, options);
    if (result.success && result.state) {
      this.state = result.state;
    }
    return result;
  }

  createId(prefix?: string): ID {
    return createId(prefix);
  }
}

export function createProjectBuilder(
  name: string,
  version: string,
  options?: BuilderInitOptions,
): ProjectBuilder {
  return ProjectBuilder.create(name, version, options);
}
