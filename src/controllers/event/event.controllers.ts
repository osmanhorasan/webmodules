/**
 * @fileoverview Tip güvenli EventEmitter sınıfı
 * @module event/controllers
 *
 * Ne iş yapar?
 * `on`, `off`, `emit` ve `clear` ile `EventType` tabanlı pub/sub sistemi sağlar.
 *
 * Nerede kullanılır?
 * - controllers/editor/editor.controllers.ts
 * - controllers/event/index.ts
 */
import { Timestamp } from "../../modules/common/core.types";
import { EventHandler, EventPayload, EventType } from "../../modules/event/event.types";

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