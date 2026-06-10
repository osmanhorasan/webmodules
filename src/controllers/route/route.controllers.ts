/**
 * @fileoverview Route oluşturma ve doğrulama
 * @module route/utils
 *
 * Ne iş yapar?
 * `RouteControllers.create` ve `validate` ile SPA yönlendirme tanımları yönetilir.
 *
 * Nerede kullanılır?
 * - controllers/project
 * - controllers/builder
 */
import type { ID, Path } from "../../modules/common/index";
import type { Route } from "../../modules/route/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace RouteControllers {
  export function create(
    id: ID,
    path: Path,
    name: string,
    options?: Partial<Route>,
  ): Route {
    return {
      id,
      path,
      name,
      ...options,
    };
  }

  export function validate(route: Route): ValidationResult {
    const errors: ValidationError[] = [];

    if (!route.id)
      errors.push({
        field: "id",
        message: "Route ID is required",
        code: "REQUIRED",
      });
    if (!route.path)
      errors.push({
        field: "path",
        message: "Route path is required",
        code: "REQUIRED",
      });
    if (!route.name)
      errors.push({
        field: "name",
        message: "Route name is required",
        code: "REQUIRED",
      });

    const hasTarget =
      !!route.page ||
      !!route.component ||
      !!route.redirect ||
      (route.children && route.children.length > 0);

    if (!hasTarget)
      errors.push({
        field: "target",
        message:
          "Route must define a page, component, redirect, or child routes",
        code: "REQUIRED",
      });

    if (route.children) {
      route.children.forEach((child, index) => {
        const childResult = validate(child);
        childResult.errors.forEach((error) => {
          errors.push({
            ...error,
            field: `children[${index}].${error.field}`,
          });
        });
      });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createRoute(
  id: ID,
  path: Path,
  name: string,
  options?: Partial<Route>,
): Route {
  return RouteControllers.create(id, path, name, options);
}
