/**
 * @fileoverview Extension telemetry (in-memory + optional sink)
 * @module extension/telemetry
 */
import type { Timestamp } from "../../modules/common/index";
import type { ExtensionTelemetryEvent } from "../../modules/extension/index";

export type ExtensionTelemetrySink = (event: ExtensionTelemetryEvent) => void;

const buffer: ExtensionTelemetryEvent[] = [];
let sink: ExtensionTelemetrySink | undefined;

export function setExtensionTelemetrySink(
  next: ExtensionTelemetrySink | undefined,
): void {
  sink = next;
}

export function emitExtensionTelemetry(
  event: Omit<ExtensionTelemetryEvent, "timestamp"> & {
    readonly timestamp?: Timestamp;
  },
): void {
  const full: ExtensionTelemetryEvent = {
    ...event,
    timestamp: event.timestamp ?? (new Date().toISOString() as Timestamp),
  };
  buffer.push(full);
  if (buffer.length > 200) buffer.shift();
  try {
    sink?.(full);
  } catch {
    /* ignore sink errors */
  }
}

export function getExtensionTelemetryBuffer(): readonly ExtensionTelemetryEvent[] {
  return [...buffer];
}

export function clearExtensionTelemetryBuffer(): void {
  buffer.length = 0;
}
