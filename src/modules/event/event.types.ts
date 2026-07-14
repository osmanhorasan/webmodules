/**
 * @fileoverview Uygulama event sistemi tip tanımları
 * @module event
 *
 * Ne iş yapar?
 * `EventType` union, `EventPayload` ve `EventHandler` ile tip güvenli pub/sub sözleşmesi sağlar.
 *
 * Nerede kullanılır?
 * - controllers/event/event.controllers.ts
 * - controllers/editor/editor.controllers.ts
 */
import type { Timestamp } from "../common/index";

export type EventType =
  | "element:created" | "element:updated" | "element:deleted" | "element:selected"
  | "element:dragged" | "element:dropped"
  | "page:created" | "page:updated" | "page:published" | "page:deleted" | "page:rendered"
  | "component:created" | "component:updated" | "component:deleted"
  | "component:edit-started" | "component:edit-ended" | "component:canvas-rendered"
  | "component:instances-synced"
  | "layout:created" | "layout:updated" | "layout:deleted" | "layout:applied"
  | "layout:edit-started" | "layout:edit-ended" | "layout:canvas-rendered" | "layout:pages-synced"
  | "theme:created" | "theme:updated" | "theme:deleted" | "theme:changed" | "theme:applied"
  | "route:created" | "route:updated" | "route:deleted" | "route:changed" | "route:navigated"
  | "navigation:created" | "navigation:updated" | "navigation:deleted" | "navigation:rendered"
  | "asset:created" | "asset:updated" | "asset:deleted" | "asset:uploaded"
  | "dragdrop:started" | "dragdrop:ended" | "dragdrop:cancelled"
  | "validation:started" | "validation:completed" | "validation:failed"
  | "render:started" | "render:completed" | "render:failed"
  | "project:updated" | "project:metadata:updated" | "project:imported" | "project:saved" | "project:autosaved" | "project:validated"
  | "editor:initialized" | "editor:destroyed"
  | "history:undo" | "history:redo" | "history:cleared"
  | "factory:registered" | "factory:created"
  | "panel:created" | "panel:updated" | "panel:deleted"
  | "panel:visibility:changed" | "panel:size:changed" | "panel:active:changed"
  | "panel:toolbar:clicked"
  | "inspector:context"
  | "viewport:changed"
  | "extension:installed"
  | "extension:updated"
  | "extension:uninstalled"
  | "extension:enabled"
  | "extension:disabled"
  | "extension:failed";

export interface EventPayload<T = any> {
  readonly type: EventType;
  readonly data: T;
  readonly timestamp: Timestamp;
  readonly source?: string;
}

export type EventHandler<T = any> = (payload: EventPayload<T>) => void | Promise<void>;



