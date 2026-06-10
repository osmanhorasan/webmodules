/**
 * @fileoverview HTML render pipeline tip tanımları.
 * @module render
 *
 * Ne iş yapar?
 * Element/sayfa HTML çıktısı üretim sürecinin seçeneklerini (`RenderOptions`),
 * sonuçlarını (`RenderResult`) ve editör render ayarlarını (`RenderConfig`) tanımlar.
 *
 * Nerede kullanılır?
 * - `controllers/render` — HTML serileştirme motoru
 * - `controllers/editor` — `renderWithConfig` ile DOM render
 */

import type { ID } from "../common/index";
import type { HTMLElementTypes } from "../html/index";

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

export interface RenderConfig {
  readonly target?: HTMLElement | string;
  readonly validateBeforeRender?: boolean;
  readonly clearBeforeRender?: boolean;
  readonly onRenderStart?: () => void;
  readonly onRenderComplete?: (element: HTMLElementTypes | null) => void;
  readonly onRenderError?: (error: Error) => void;
}
