/**
 * @fileoverview Editor event abonelik yardımcıları
 * @module editor/events
 */

export type EditorEventHandler = (payload: unknown) => void;

export function createEditorEventBus() {
  const listeners = new Map<string, Set<EditorEventHandler>>();

  return {
    on(event: string, handler: EditorEventHandler): () => void {
      const set = listeners.get(event) ?? new Set();
      set.add(handler);
      listeners.set(event, set);
      return () => set.delete(handler);
    },
    off(event: string, handler: EditorEventHandler): void {
      listeners.get(event)?.delete(handler);
    },
    emit(event: string, payload?: unknown): void {
      const set = listeners.get(event);
      if (!set) return;
      for (const handler of set) {
        handler(payload);
      }
    },
    clear(): void {
      listeners.clear();
    },
  };
}

export type EditorEventBus = ReturnType<typeof createEditorEventBus>;
