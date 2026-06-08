/**
 * @fileoverview Render type definitions
 * @module render
 */

import type { ID } from "../common/index";

export type RenderFormat = "html" | "text";

export type RenderStatus = "pending" | "running" | "completed" | "failed";

export type RenderSourceType =
  | "element"
  | "component"
  | "page"
  | "layout"
  | "project";

export interface RenderOptions {
  readonly format?: RenderFormat;
  readonly minify?: boolean;
  readonly indent?: number;
  readonly selfClosing?: boolean;
  readonly variables?: Readonly<Record<string, string>>;
}

export interface RenderContext {
  readonly sourceType: RenderSourceType;
  readonly sourceId?: ID;
  readonly options?: RenderOptions;
}

export interface RenderError {
  readonly field: string;
  readonly message: string;
  readonly code: string;
}

export interface RenderResult {
  readonly status: RenderStatus;
  readonly format: RenderFormat;
  readonly output: string;
  readonly context?: RenderContext;
  readonly errors?: readonly RenderError[];
  readonly duration?: number;
}
