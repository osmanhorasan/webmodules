/**
 * @fileoverview Proje oluşturma ve kapsamlı doğrulama
 * @module project/utils
 *
 * Ne iş yapar?
 * `ProjectControllers` ile metadata/proje oluşturulur; tüm alt domain koleksiyonları çapraz doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/editor
 * - controllers/builder
 */
import type { ProjectMetadata, ProjectSchema } from "../../modules/project/index";
import { ThemeControllers } from "../theme/index";
import { ThemeLibraryController } from "../theme/theme-library.controllers";
import { ComponentControllers } from "../component/index";
import { LayoutControllers } from "../layout/index";
import { PageControllers } from "../page/index";
import { RouteControllers } from "../route/index";
import { AssetControllers } from "../asset/index";
import { NavigationControllers } from "../navigation/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace ProjectControllers {
  export function createMetadata(
    name: string,
    version: string,
    options?: Partial<ProjectMetadata>,
  ): ProjectMetadata {
    return {
      name,
      version,
      ...options,
    };
  }

  export function create(
    metadata: ProjectMetadata,
    options?: Omit<Partial<ProjectSchema>, "metadata">,
  ): ProjectSchema {
    return ensureTheme({
      metadata,
      ...options,
    });
  }

  export function ensureTheme(project: ProjectSchema): ProjectSchema {
    return ThemeLibraryController.ensureLibrary(project);
  }

  export function validateMetadata(metadata: ProjectMetadata): ValidationResult {
    const errors: ValidationError[] = [];

    if (!metadata.name)
      errors.push({
        field: "name",
        message: "Project name is required",
        code: "REQUIRED",
      });
    if (!metadata.version)
      errors.push({
        field: "version",
        message: "Project version is required",
        code: "REQUIRED",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validate(project: ProjectSchema): ValidationResult {
    const errors: ValidationError[] = [];

    if (!project.metadata)
      errors.push({
        field: "metadata",
        message: "Project metadata is required",
        code: "REQUIRED",
      });
    else {
      const metadataResult = validateMetadata(project.metadata);
      metadataResult.errors.forEach((error) => {
        errors.push({ ...error, field: `metadata.${error.field}` });
      });
    }

    const hasContent =
      (project.pages && project.pages.length > 0) ||
      (project.components && project.components.length > 0) ||
      (project.routes && project.routes.length > 0);

    if (!hasContent)
      errors.push({
        field: "content",
        message: "Project must have at least one page, component, or route",
        code: "REQUIRED",
      });

    project.components?.forEach((item, index) => {
      const result = ComponentControllers.validate(item);
      result.errors.forEach((error) => {
        errors.push({
          ...error,
          field: `components[${index}].${error.field}`,
        });
      });
    });

    project.layouts?.forEach((item, index) => {
      const result = LayoutControllers.validate(item);
      result.errors.forEach((error) => {
        errors.push({
          ...error,
          field: `layouts[${index}].${error.field}`,
        });
      });
    });

    project.pages?.forEach((item, index) => {
      const result = PageControllers.validate(item);
      result.errors.forEach((error) => {
        errors.push({
          ...error,
          field: `pages[${index}].${error.field}`,
        });
      });
    });

    project.routes?.forEach((item, index) => {
      const result = RouteControllers.validate(item);
      result.errors.forEach((error) => {
        errors.push({
          ...error,
          field: `routes[${index}].${error.field}`,
        });
      });
    });

    project.assets?.forEach((item, index) => {
      const result = AssetControllers.validate(item);
      result.errors.forEach((error) => {
        errors.push({
          ...error,
          field: `assets[${index}].${error.field}`,
        });
      });
    });

    project.navigations?.forEach((item, index) => {
      const result = NavigationControllers.validate(item);
      result.errors.forEach((error) => {
        errors.push({
          ...error,
          field: `navigations[${index}].${error.field}`,
        });
      });
    });

    const themes = project.themes?.length
      ? project.themes
      : project.theme
        ? [project.theme]
        : [];

    themes.forEach((item, index) => {
      const result = ThemeControllers.validate(item);
      result.errors.forEach((error) => {
        errors.push({
          ...error,
          field: themes.length > 1 ? `themes[${index}].${error.field}` : `theme.${error.field}`,
        });
      });
    });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createProjectMetadata(
  name: string,
  version: string,
  options?: Partial<ProjectMetadata>,
): ProjectMetadata {
  return ProjectControllers.createMetadata(name, version, options);
}

export function createProject(
  metadata: ProjectMetadata,
  options?: Omit<Partial<ProjectSchema>, "metadata">,
): ProjectSchema {
  return ProjectControllers.create(metadata, options);
}
