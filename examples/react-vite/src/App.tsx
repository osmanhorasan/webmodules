import { useMemo, useRef } from "react";
import type { ID, Path } from "@horasan/webmodules";
import { useEditor } from "@horasan/webmodules-react";

export function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const options = useMemo(
    () => ({
      features: { onboarding: false } as const,
      project: {
        metadata: { name: "React Vite Demo", version: "1.0.0" },
        pages: [
          {
            id: "home" as ID,
            name: "home",
            title: "Ana Sayfa",
            route: "/" as Path,
            content: [{ tag: "h1", content: "React + Webmodules" }],
          },
        ],
      },
    }),
    [],
  );

  useEditor(containerRef, options);

  return <div ref={containerRef} style={{ height: "100%" }} />;
}
