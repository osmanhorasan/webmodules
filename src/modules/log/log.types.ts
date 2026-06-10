/**
 * @fileoverview Loglama tip tanımları
 * @module log
 *
 * Ne iş yapar?
 * `LogLevel`, `LogEntry`, `LogConfig` ve `Logger` sınıfı ile yapılandırılabilir loglama sağlar.
 *
 * Nerede kullanılır?
 * - controllers/log/log.controllers.ts
 */
import type { ID, Timestamp } from "../common/index";

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogContext = Readonly<Record<string, unknown>>;

export interface LogEntry {
  readonly id?: ID;
  readonly level: LogLevel;
  readonly message: string;
  readonly timestamp: Timestamp;
  readonly source?: string;
  readonly context?: LogContext;
}

export interface LogConfig {
  readonly minLevel?: LogLevel;
  readonly enabled?: boolean;
  readonly maxEntries?: number;
}

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

export class Logger {
  private entries: LogEntry[] = [];
  private config: Required<LogConfig>;

  constructor(config?: LogConfig) {
    this.config = {
      minLevel: config?.minLevel ?? "info",
      enabled: config?.enabled ?? true,
      maxEntries: config?.maxEntries ?? 100,
    };
  }

  private shouldLog(level: LogLevel): boolean {
    return (
      this.config.enabled &&
      LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[this.config.minLevel]
    );
  }

  private write(
    level: LogLevel,
    message: string,
    context?: LogContext,
    source?: string,
  ): LogEntry {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString() as Timestamp,
      context,
      source,
    };

    if (this.shouldLog(level)) {
      this.entries.push(entry);
      if (this.entries.length > this.config.maxEntries) {
        this.entries.shift();
      }
    }

    return entry;
  }

  debug(message: string, context?: LogContext, source?: string): LogEntry {
    return this.write("debug", message, context, source);
  }

  info(message: string, context?: LogContext, source?: string): LogEntry {
    return this.write("info", message, context, source);
  }

  warn(message: string, context?: LogContext, source?: string): LogEntry {
    return this.write("warn", message, context, source);
  }

  error(message: string, context?: LogContext, source?: string): LogEntry {
    return this.write("error", message, context, source);
  }

  getEntries(): readonly LogEntry[] {
    return this.entries;
  }

  clear(): void {
    this.entries = [];
  }
}
