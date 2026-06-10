/**
 * @fileoverview Navigasyon oluşturma ve doğrulama
 * @module navigation/utils
 *
 * Ne iş yapar?
 * `NavigationControllers` ile menü ve menü öğeleri oluşturulur ve doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/project
 * - controllers/builder
 */
import type { ID, Path } from "../../modules/common/index";
import type {
  Navigation,
  NavigationItem,
  NavigationType,
} from "../../modules/navigation/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

const NAVIGATION_TYPES: readonly NavigationType[] = [
  "header",
  "footer",
  "sidebar",
  "breadcrumb",
  "tabs",
  "menu",
];

export namespace NavigationControllers {
  export function createItem(
    id: ID,
    label: string,
    options?: Partial<NavigationItem>,
  ): NavigationItem {
    return {
      id,
      label,
      ...options,
    };
  }

  export function create(
    id: ID,
    name: string,
    type: NavigationType,
    items: readonly NavigationItem[],
    options?: Partial<Navigation>,
  ): Navigation {
    return {
      id,
      name,
      type,
      items,
      ...options,
    };
  }

  export function validateItem(item: NavigationItem): ValidationResult {
    const errors: ValidationError[] = [];

    if (!item.id)
      errors.push({
        field: "id",
        message: "Navigation item ID is required",
        code: "REQUIRED",
      });
    if (!item.label)
      errors.push({
        field: "label",
        message: "Navigation item label is required",
        code: "REQUIRED",
      });

    const hasTarget =
      !!item.route || !!item.url || (item.children && item.children.length > 0);

    if (!hasTarget)
      errors.push({
        field: "target",
        message:
          "Navigation item must define a route, url, or child items",
        code: "REQUIRED",
      });

    if (item.children) {
      item.children.forEach((child, index) => {
        const childResult = validateItem(child);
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

  export function validate(navigation: Navigation): ValidationResult {
    const errors: ValidationError[] = [];

    if (!navigation.id)
      errors.push({
        field: "id",
        message: "Navigation ID is required",
        code: "REQUIRED",
      });
    if (!navigation.name)
      errors.push({
        field: "name",
        message: "Navigation name is required",
        code: "REQUIRED",
      });
    if (!navigation.type)
      errors.push({
        field: "type",
        message: "Navigation type is required",
        code: "REQUIRED",
      });
    else if (!NAVIGATION_TYPES.includes(navigation.type))
      errors.push({
        field: "type",
        message: "Navigation type is invalid",
        code: "INVALID",
      });
    if (!navigation.items || navigation.items.length === 0)
      errors.push({
        field: "items",
        message: "Navigation must have at least one item",
        code: "REQUIRED",
      });
    else {
      navigation.items.forEach((item, index) => {
        const itemResult = validateItem(item);
        itemResult.errors.forEach((error) => {
          errors.push({
            ...error,
            field: `items[${index}].${error.field}`,
          });
        });
      });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createNavigationItem(
  id: ID,
  label: string,
  options?: Partial<NavigationItem>,
): NavigationItem {
  return NavigationControllers.createItem(id, label, options);
}

export function createNavigation(
  id: ID,
  name: string,
  type: NavigationType,
  items: readonly NavigationItem[],
  options?: Partial<Navigation>,
): Navigation {
  return NavigationControllers.create(id, name, type, items, options);
}
