import { useEffect, useState } from "react";
import type { EditorState } from "@horasan/webmodules";

type EditorClass = (typeof import("@horasan/webmodules"))["Editor"];
type EditorInstance = InstanceType<EditorClass>;

/**
 * Subscribes to editor state via polling `getState()` on animation frames.
 * For event-driven updates, prefer `editor.on(...)` in your host code.
 */
export function useEditorProject(editor: EditorInstance | null): EditorState | null {
  const [state, setState] = useState<EditorState | null>(null);

  useEffect(() => {
    if (!editor) {
      setState(null);
      return;
    }

    let frame = 0;
    const tick = () => {
      setState(editor.getState());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [editor]);

  return state;
}
