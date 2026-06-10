/**
 * @fileoverview Sayfa oluşturma, doğrulama ve builder
 * @module page/utils
 *
 * Ne iş yapar?
 * `PageControllers`, `PageBuilder` ve `createPage` ile sayfa modelleri oluşturulur ve doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/editor
 * - controllers/project
 * - controllers/builder
 * - controllers/render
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

export class PageBuilder {
  private id = "";
  private name = "";
  private title = "";
  private route = "/" as Path;
  private content: HTMLElementTypes[] = [];
  private options: Partial<Page> = {};

  setId(id: ID): this {
    this.id = id;
    return this;
  }

  setName(name: string): this {
    this.name = name;
    return this;
  }

  setTitle(title: string): this {
    this.title = title;
    return this;
  }

  setRoute(route: Path): this {
    this.route = route;
    return this;
  }

  addContent(element: HTMLElementTypes): this {
    this.content.push(element);
    return this;
  }

  setContent(content: readonly HTMLElementTypes[]): this {
    this.content = [...content];
    return this;
  }

  setOptions(options: Partial<Page>): this {
    this.options = options;
    return this;
  }

  build(): Page {
    if (!this.id || !this.name || !this.title) {
      throw new Error("Page id, name and title are required");
    }
    return PageControllers.create(
      this.id,
      this.name,
      this.title,
      this.route,
      this.content,
      this.options,
    );
  }
}
