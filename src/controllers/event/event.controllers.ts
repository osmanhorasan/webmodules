/**
 * @fileoverview Event utility functions
 * @module event/utils
 */

import type { Timestamp } from "../../modules/common/index";
import {
  EventEmitter,
  type EventType,
  type EventPayload,
} from "../../modules/event/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

const EVENT_TYPES: readonly EventType[] = [
  "element:created",
  "element:updated",
  "element:deleted",
  "element:dragged",
  "element:dropped",
  "page:created",
  "page:updated",
  "page:published",
  "page:deleted",
  "page:rendered",
  "component:created",
  "component:updated",
  "component:deleted",
  "layout:created",
  "layout:updated",
  "layout:deleted",
  "layout:applied",
  "theme:created",
  "theme:updated",
  "theme:deleted",
  "theme:changed",
  "theme:applied",
  "route:created",
  "route:updated",
  "route:deleted",
  "route:changed",
  "route:navigated",
  "navigation:created",
  "navigation:updated",
  "navigation:deleted",
  "navigation:rendered",
  "asset:created",
  "asset:updated",
  "asset:deleted",
  "asset:uploaded",
  "dragdrop:started",
  "dragdrop:ended",
  "dragdrop:cancelled",
  "validation:started",
  "validation:completed",
  "validation:failed",
  "render:started",
  "render:completed",
  "render:failed",
  "project:updated",
  "project:metadata:updated",
  "project:imported",
  "project:saved",
  "project:autosaved",
  "project:validated",
  "editor:initialized",
  "editor:destroyed",
  "history:undo",
  "history:redo",
  "history:cleared",
  "factory:registered",
  "factory:created",
];

export namespace EventControllers {
  export function createEmitter(): EventEmitter {
    return new EventEmitter();
  }

  export function createPayload<T>(
    type: EventType,
    data: T,
    source?: string,
  ): EventPayload<T> {
    return {
      type,
      data,
      timestamp: new Date().toISOString() as Timestamp,
      source,
    };
  }

  export function validatePayload(payload: EventPayload): ValidationResult {
    const errors: ValidationError[] = [];

    if (!payload.type)
      errors.push({
        field: "type",
        message: "Event type is required",
        code: "REQUIRED",
      });
    else if (!EVENT_TYPES.includes(payload.type))
      errors.push({
        field: "type",
        message: "Event type is invalid",
        code: "INVALID",
      });
    if (payload.data === undefined)
      errors.push({
        field: "data",
        message: "Event data is required",
        code: "REQUIRED",
      });
    if (!payload.timestamp)
      errors.push({
        field: "timestamp",
        message: "Event timestamp is required",
        code: "REQUIRED",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createEventEmitter(): EventEmitter {
  return EventControllers.createEmitter();
}

export function createEventPayload<T>(
  type: EventType,
  data: T,
  source?: string,
): EventPayload<T> {
  return EventControllers.createPayload(type, data, source);
}
