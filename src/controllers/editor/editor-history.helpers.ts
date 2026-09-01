/**
 * @fileoverview Undo/redo yığını — Editor'dan bağımsız saf geçmiş işlemleri
 */
import type { ProjectSchema } from "../../modules/project/index";

export const HISTORY_LIMIT = 100;

export interface EditorHistoryBuffer {
  stack: ProjectSchema[];
  index: number;
}

export function cloneProjectSnapshot(project: ProjectSchema): ProjectSchema {
  return JSON.parse(JSON.stringify(project)) as ProjectSchema;
}

export function createHistoryBuffer(): EditorHistoryBuffer {
  return { stack: [], index: -1 };
}

export function canUndoHistory(enabled: boolean, index: number): boolean {
  return enabled && index > 0;
}

export function canRedoHistory(
  enabled: boolean,
  buffer: EditorHistoryBuffer,
): boolean {
  return enabled && buffer.index < buffer.stack.length - 1;
}

export function pushHistorySnapshot(
  buffer: EditorHistoryBuffer,
  project: ProjectSchema,
  enabled: boolean,
): EditorHistoryBuffer {
  if (!enabled) return buffer;

  let stack = buffer.stack;
  let index = buffer.index;
  if (index < stack.length - 1) {
    stack = stack.slice(0, index + 1);
  }
  stack = [...stack, cloneProjectSnapshot(project)];
  index = stack.length - 1;
  if (stack.length > HISTORY_LIMIT) {
    stack = stack.slice(1);
    index -= 1;
  }
  return { stack, index };
}

export function undoHistory(
  buffer: EditorHistoryBuffer,
  enabled: boolean,
): { buffer: EditorHistoryBuffer; project: ProjectSchema } | null {
  if (!canUndoHistory(enabled, buffer.index)) return null;
  const index = buffer.index - 1;
  const project = cloneProjectSnapshot(buffer.stack[index]!);
  return { buffer: { stack: buffer.stack, index }, project };
}

export function redoHistory(
  buffer: EditorHistoryBuffer,
  enabled: boolean,
): { buffer: EditorHistoryBuffer; project: ProjectSchema } | null {
  if (!canRedoHistory(enabled, buffer)) return null;
  const index = buffer.index + 1;
  const project = cloneProjectSnapshot(buffer.stack[index]!);
  return { buffer: { stack: buffer.stack, index }, project };
}

export function resetHistory(project: ProjectSchema): EditorHistoryBuffer {
  return { stack: [cloneProjectSnapshot(project)], index: 0 };
}

export function clearHistoryBuffer(): EditorHistoryBuffer {
  return { stack: [], index: -1 };
}
