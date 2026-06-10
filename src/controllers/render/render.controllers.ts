/**
 * @fileoverview HTML serileştirme ve render motoru
 * @module render/utils
 *
 * Ne iş yapar?
 * `RenderControllers` ile `HTMLElementTypes` ağacı HTML string'e dönüştürülür; element ve sayfa render desteklenir.
 *
 * Nerede kullanılır?
 * - controllers/editor
 * - controllers/render/index.ts
 */
import type { ID } from "../../modules/common/index";
import type { HTMLElementTypes } from "../../modules/html/index";
import type { Page } from "../../modules/page/index";
import type {
  RenderContext,
  RenderError,
  RenderFormat,
  RenderOptions,
  RenderResult,
  RenderSourceType,
  RenderStatus,
} from "../../modules/render/index";
import { HTMLElementControllers } from "../html/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const ATTRIBUTE_ALIASES: Record<string, string> = {
  className: "class",
  htmlFor: "for",
};

export namespace RenderControllers {
  export function createOptions(options?: RenderOptions): RenderOptions {
    return {
      format: "html",
      minify: false,
      indent: 2,
      selfClosing: true,
      ...options,
    };
  }

  export function createContext(
    sourceType: RenderSourceType,
    options?: Omit<RenderContext, "sourceType">,
  ): RenderContext {
    return {
      sourceType,
      ...options,
    };
  }

  export function createResult(
    status: RenderStatus,
    format: RenderFormat,
    output: string,
    options?: Omit<RenderResult, "status" | "format" | "output">,
  ): RenderResult {
    return {
      status,
      format,
      output,
      ...options,
    };
  }

  export function renderElement(
    element: HTMLElementTypes,
    options?: RenderOptions,
    context?: RenderContext,
  ): RenderResult {
    const start = Date.now();
    const resolved = createOptions(options);

    if (!HTMLElementControllers.validate(element)) {
      return createResult("failed", resolved.format ?? "html", "", {
        context: context ?? createContext("element"),
        errors: [
          {
            field: "element",
            message: "Element is invalid",
            code: "INVALID",
          },
        ],
        duration: Date.now() - start,
      });
    }

    try {
      const output = serializeElement(element, resolved, 0);
      return createResult("completed", resolved.format ?? "html", output, {
        context: context ?? createContext("element"),
        duration: Date.now() - start,
      });
    } catch (error) {
      return createResult("failed", resolved.format ?? "html", "", {
        context: context ?? createContext("element"),
        errors: [
          {
            field: "element",
            message:
              error instanceof Error ? error.message : "Render failed",
            code: "RENDER_ERROR",
          },
        ],
        duration: Date.now() - start,
      });
    }
  }

  export function renderPage(
    page: Page,
    options?: RenderOptions,
  ): RenderResult {
    const start = Date.now();
    const resolved = createOptions(options);
    const context = createContext("page", {
      sourceId: page.id,
      options: resolved,
    });

    if (!page.content || page.content.length === 0) {
      return createResult("failed", resolved.format ?? "html", "", {
        context,
        errors: [
          {
            field: "content",
            message: "Page has no content to render",
            code: "REQUIRED",
          },
        ],
        duration: Date.now() - start,
      });
    }

    const parts: string[] = [];
    const errors: RenderError[] = [];

    page.content.forEach((element, index) => {
      const result = renderElement(element, resolved, createContext("element"));
      if (result.status === "completed") parts.push(result.output);
      else
        errors.push({
          field: `content[${index}]`,
          message: result.errors?.[0]?.message ?? "Render failed",
          code: "RENDER_ERROR",
        });
    });

    if (errors.length > 0) {
      return createResult("failed", resolved.format ?? "html", "", {
        context,
        errors,
        duration: Date.now() - start,
      });
    }

    const output = resolved.minify
      ? parts.join("")
      : parts.join(resolved.format === "text" ? "\n" : "\n");

    return createResult("completed", resolved.format ?? "html", output, {
      context,
      duration: Date.now() - start,
    });
  }

  export function validateOptions(options: RenderOptions): ValidationResult {
    const errors: ValidationError[] = [];

    if (options.format && options.format !== "html" && options.format !== "text")
      errors.push({
        field: "format",
        message: "Render format is invalid",
        code: "INVALID",
      });
    if (options.indent !== undefined && options.indent < 0)
      errors.push({
        field: "indent",
        message: "Render indent cannot be negative",
        code: "INVALID",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validate(result: RenderResult): ValidationResult {
    const errors: ValidationError[] = [];

    if (!result.status)
      errors.push({
        field: "status",
        message: "Render status is required",
        code: "REQUIRED",
      });
    if (!result.format)
      errors.push({
        field: "format",
        message: "Render format is required",
        code: "REQUIRED",
      });

    if (result.status === "completed" && !result.output)
      errors.push({
        field: "output",
        message: "Completed render must include output",
        code: "REQUIRED",
      });

    if (result.status === "failed" && (!result.errors || result.errors.length === 0))
      errors.push({
        field: "errors",
        message: "Failed render must include errors",
        code: "REQUIRED",
      });

    if (result.context?.options) {
      const optionsResult = validateOptions(result.context.options);
      optionsResult.errors.forEach((error) => {
        errors.push({ ...error, field: `context.options.${error.field}` });
      });
    }

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

function serializeElement(
  element: HTMLElementTypes,
  options: RenderOptions,
  depth: number,
): string {
  if (options.format === "text") {
    const childText =
      element.children?.map((child) => serializeElement(child, options, depth + 1)).join("") ?? "";
    return `${element.content ?? ""}${childText}`;
  }

  const tag = element.tag;
  const attrs = formatAttributes(element.attributes, options.variables);
  const indent = options.minify ? "" : " ".repeat((options.indent ?? 0) * depth);
  const childIndent = options.minify ? "" : " ".repeat((options.indent ?? 0) * (depth + 1));
  const newline = options.minify ? "" : "\n";
  const useSelfClosing = options.selfClosing !== false && VOID_TAGS.has(tag);

  if (useSelfClosing) {
    return `${indent}<${tag}${attrs}${options.selfClosing ? " /" : ""}>${newline}`;
  }

  const childHtml =
    element.children
      ?.map((child) => serializeElement(child, options, depth + 1))
      .join(newline) ?? "";

  const content = escapeHtml(element.content ?? "");
  const inner = [content, childHtml].filter(Boolean).join(newline);

  if (!inner) {
    return `${indent}<${tag}${attrs}></${tag}>${newline}`;
  }

  return `${indent}<${tag}${attrs}>${newline}${inner}${newline}${indent}</${tag}>${newline}`;
}

function formatAttributes(
  attributes?: Record<string, unknown>,
  variables?: Readonly<Record<string, string>>,
): string {
  if (!attributes) return "";

  return Object.entries(attributes)
    .filter(([, value]) => value !== undefined && value !== null && value !== false)
    .map(([key, value]) => {
      const name = ATTRIBUTE_ALIASES[key] ?? key;
      if (value === true) return ` ${name}`;
      const raw = String(value);
      const resolved = variables ? applyVariables(raw, variables) : raw;
      return ` ${name}="${escapeAttribute(resolved)}"`;
    })
    .join("");
}

function applyVariables(
  value: string,
  variables: Readonly<Record<string, string>>,
): string {
  return value.replace(/\{\{(\w+)\}\}/g, (_, key: string) => variables[key] ?? "");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

export function renderHTMLElement(
  element: HTMLElementTypes,
  options?: RenderOptions,
): RenderResult {
  return RenderControllers.renderElement(element, options);
}
