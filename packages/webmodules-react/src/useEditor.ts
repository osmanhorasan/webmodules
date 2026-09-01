import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { EditorOptions } from "@horasan/webmodules";

export type UseEditorOptions = Omit<EditorOptions, "container">;

type EditorClass = (typeof import("@horasan/webmodules"))["Editor"];
type EditorInstance = InstanceType<EditorClass>;

/**
 * Mounts `Editor` on a container ref. Destroys on unmount (StrictMode-safe).
 * Pass a stable `options` object (useMemo) to avoid unnecessary remounts.
 */
export function useEditor(
  containerRef: RefObject<HTMLElement | null>,
  options: UseEditorOptions | null,
): EditorInstance | null {
  const [editor, setEditor] = useState<EditorInstance | null>(null);
  const instanceRef = useRef<EditorInstance | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !options) {
      return;
    }

    let cancelled = false;

    void import("@horasan/webmodules").then(({ Editor: EditorCtor }) => {
      if (cancelled) return;
      instanceRef.current?.destroy();
      const instance = new EditorCtor({ ...options, container });
      instanceRef.current = instance;
      setEditor(instance);
    });

    return () => {
      cancelled = true;
      instanceRef.current?.destroy();
      instanceRef.current = null;
      setEditor(null);
    };
  }, [containerRef, options]);

  return editor;
}
