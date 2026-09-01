/**
 * Örnek UI Kit + küçük trusted plugin
 * Host: import { acmeUiKit } from "../examples/acme-ui-kit/src";
 *       new Editor({ extensions: [acmeUiKit], ... })
 */
import {
  defineExtension,
  HTMLElementControllers,
  type ID,
} from "@horasan/webmodules";

export const acmeUiKit = defineExtension({
  manifest: {
    id: "acme.ui-kit",
    name: "Acme UI Kit",
    version: "1.0.0",
    kind: "bundle",
    description: "Örnek kart bileşeni + araç paneli",
    author: "Acme",
    license: "MIT",
    engines: { webmodules: "^2.0.0" },
    contributes: {
      components: true,
      panels: true,
      toolbarActions: true,
    },
    permissions: ["panels", "toolbar", "hooks"],
    changelog: "1.0.0 — ilk sürüm",
  },
  content: {
    components: [
      {
        id: "acme-card" as ID,
        name: "Acme Kart",
        category: "content",
        group: "Acme UI Kit",
        element: HTMLElementControllers.create("div", {
          attributes: {
            class: "acme-card",
            style:
              "padding:1rem;border:1px solid #e2e8f0;border-radius:8px;background:#fff",
          } as Record<string, unknown>,
          children: [
            HTMLElementControllers.create("h3", {
              content: "Acme Kart",
              attributes: { style: "margin:0 0 0.5rem" } as Record<string, unknown>,
            }),
            HTMLElementControllers.create("p", {
              content: "examples/acme-ui-kit paketinden.",
              attributes: {
                style: "margin:0;color:#64748b",
              } as Record<string, unknown>,
            }),
          ] as unknown as readonly HTMLElement[],
        }),
        metadata: {
          id: "acme-card" as ID,
          type: "component",
          category: "content",
          label: "Acme Kart",
        },
        version: "1.0.0",
      },
    ],
  },
  activate(ctx) {
    ctx.registerPanel({
      id: "acme-tools" as ID,
      title: "Acme",
      zone: "left",
      mount(container) {
        const doc = container.ownerDocument;
        const root = doc.createElement("div");
        root.style.padding = "0.75rem";
        root.innerHTML =
          "<strong>Acme Tools</strong><p style='font-size:12px;color:#64748b'>Trusted npm plugin paneli.</p>";
        container.replaceChildren(root);
      },
    });
    ctx.registerToolbarAction({
      panelId: "extensions" as ID,
      actionId: "acme-ping" as ID,
      label: "Acme ping",
      onClick() {
        ctx.notify("Acme ping!", "info");
      },
    });
    ctx.notify("Acme UI Kit aktif", "info");
    return () => ctx.notify("Acme UI Kit kapandı", "info");
  },
});

export default acmeUiKit;
