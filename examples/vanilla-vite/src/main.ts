import { Editor } from "@horasan/webmodules";
import type { ID, Path } from "@horasan/webmodules";

const editor = new Editor({
  container: "#wm",
  features: { onboarding: false },
  project: {
    metadata: { name: "Vanilla Vite Demo", version: "1.0.0" },
    pages: [
      {
        id: "home" as ID,
        name: "home",
        title: "Ana Sayfa",
        route: "/" as Path,
        content: [{ tag: "h1", content: "Merhaba Webmodules" }],
      },
    ],
  },
});

window.addEventListener("beforeunload", () => {
  editor.destroy();
});
