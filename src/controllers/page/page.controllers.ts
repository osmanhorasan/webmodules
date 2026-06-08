/**
 * @fileoverview Page utility functions
 * @module page/utils
 */

import type { ID, Path } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Page } from "../../modules/page/index";
import { HTMLElementControllers } from "../html/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

export namespace PageControllers {
  export function create(
    id: ID,
    name: string,
    title: string,
    route: Path,
    content: readonly HTMLElementTypes[],
    options?: Partial<Page>,
  ): Page {
    return {
      id,
      name,
      title,
      route,
      content,
      ...options,
    };
  }

  export function validate(page: Page): ValidationResult {
    const errors: ValidationError[] = [];

    if (!page.id)
      errors.push({
        field: "id",
        message: "Page ID is required",
        code: "REQUIRED",
      });
    if (!page.name)
      errors.push({
        field: "name",
        message: "Page name is required",
        code: "REQUIRED",
      });
    if (!page.title)
      errors.push({
        field: "title",
        message: "Page title is required",
        code: "REQUIRED",
      });
    if (!page.route)
      errors.push({
        field: "route",
        message: "Page route is required",
        code: "REQUIRED",
      });
    if (!page.content || page.content.length === 0)
      errors.push({
        field: "content",
        message: "Page must have at least one content element",
        code: "REQUIRED",
      });
    else {
      const invalidIndex = page.content.findIndex(
        (element) => !HTMLElementControllers.validate(element),
      );
      if (invalidIndex !== -1)
        errors.push({
          field: `content[${invalidIndex}]`,
          message: "Page content element is invalid",
          code: "INVALID",
        });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createPage(
  id: ID,
  name: string,
  title: string,
  route: Path,
  content: readonly HTMLElementTypes[],
  options?: Partial<Page>,
): Page {
  return PageControllers.create(id, name, title, route, content, options);
}
