/**
 * @fileoverview Loglama yardımcıları
 * @module log/utils
 *
 * Ne iş yapar?
 * `LogControllers` ile logger oluşturma, log entry üretme ve log yapılandırması doğrulanır.
 *
 * Nerede kullanılır?
 * - controllers/log/index.ts
 * - src/index.ts
 */
import type { Timestamp } from "../../modules/common/index";
import {
  Logger,
  type LogLevel,
  type LogEntry,
  type LogConfig,
  type LogContext,
} from "../../modules/log/index";
import type {
  ValidationResult,
  ValidationError,
} from "../../modules/validation/index";

const LOG_LEVELS: readonly LogLevel[] = ["debug", "info", "warn", "error"];

export namespace LogControllers {
  export function createLogger(config?: LogConfig): Logger {
    return new Logger(config);
  }

  export function createEntry(
    level: LogLevel,
    message: string,
    options?: {
      id?: string;
      source?: string;
      context?: LogContext;
      timestamp?: Timestamp;
    },
  ): LogEntry {
    return {
      level,
      message,
      timestamp: options?.timestamp ?? (new Date().toISOString() as Timestamp),
      id: options?.id,
      source: options?.source,
      context: options?.context,
    };
  }

  export function validateEntry(entry: LogEntry): ValidationResult {
    const errors: ValidationError[] = [];

    if (!entry.level)
      errors.push({
        field: "level",
        message: "Log level is required",
        code: "REQUIRED",
      });
    else if (!LOG_LEVELS.includes(entry.level))
      errors.push({
        field: "level",
        message: "Log level is invalid",
        code: "INVALID",
      });
    if (!entry.message || entry.message.trim().length === 0)
      errors.push({
        field: "message",
        message: "Log message is required",
        code: "REQUIRED",
      });
    if (!entry.timestamp)
      errors.push({
        field: "timestamp",
        message: "Log timestamp is required",
        code: "REQUIRED",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }

  export function validateConfig(config: LogConfig): ValidationResult {
    const errors: ValidationError[] = [];

    if (config.minLevel && !LOG_LEVELS.includes(config.minLevel))
      errors.push({
        field: "minLevel",
        message: "Log minLevel is invalid",
        code: "INVALID",
      });
    if (config.maxEntries !== undefined && config.maxEntries < 1)
      errors.push({
        field: "maxEntries",
        message: "Log maxEntries must be at least 1",
        code: "INVALID",
      });

    return { valid: errors.length === 0, errors, warnings: [] };
  }
}

export function createLogger(config?: LogConfig): Logger {
  return LogControllers.createLogger(config);
}

export function createLogEntry(
  level: LogLevel,
  message: string,
  options?: {
    id?: string;
    source?: string;
    context?: LogContext;
    timestamp?: Timestamp;
  },
): LogEntry {
  return LogControllers.createEntry(level, message, options);
}
