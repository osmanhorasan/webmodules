/**
 * @fileoverview Event type definitions
 * @module event
 */

import type { Timestamp } from "../common/index";

export type EventType =
  | "element:created" | "element:updated" | "element:deleted"
  | "element:dragged" | "element:dropped"
  | "page:created" | "page:updated" | "page:published" | "page:deleted" | "page:rendered"
  | "component:created" | "component:updated" | "component:deleted"
  | "layout:created" | "layout:updated" | "layout:deleted" | "layout:applied"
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
  | "factory:registered" | "factory:created";

export interface EventPayload<T = any> {
  readonly type: EventType;
  readonly data: T;
  readonly timestamp: Timestamp;
  readonly source?: string;
}

export type EventHandler<T = any> = (payload: EventPayload<T>) => void | Promise<void>;

export class EventEmitter {
  private handlers = new Map<EventType, Set<EventHandler>>();

  on<T = any>(type: EventType, handler: EventHandler<T>): () => void {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type)!.add(handler);
    return () => this.handlers.get(type)?.delete(handler);
  }

  off<T = any>(type: EventType, handler: EventHandler<T>): void {
    this.handlers.get(type)?.delete(handler);
  }

  emit<T = any>(type: EventType, data: T, source?: string): void {
    const handlers = this.handlers.get(type);
    if (handlers) {
      const payload: EventPayload<T> = { type, data, timestamp: new Date().toISOString() as Timestamp, source };
      handlers.forEach(handler => {
        try {
          handler(payload);
        } catch (error) {
          console.error(`Error in event handler for ${type}:`, error);
        }
      });
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}

