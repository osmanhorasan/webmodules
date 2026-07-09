/**
 * @fileoverview Hızlı komut paleti (Ctrl+K)
 * @module panel/command-palette
 */
import type Editor from "../editor/editor.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";
import { ToastController } from "../ui/toast.controllers";
import { getMessages } from "../../i18n";

interface CommandItem {
  readonly label: string;
  readonly keywords?: string;
  readonly run: () => void;
}

export namespace CommandPaletteController {
  export function open(root: HTMLElement, editor: Editor): void {
    const doc = root.ownerDocument;
    ensureWebmodulesStyles(doc);

    const overlay = doc.createElement("div");
    overlay.className = "wm-command-palette-overlay";

    const dialog = doc.createElement("div");
    dialog.className = "wm-command-palette-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "Komut paleti");

    const input = doc.createElement("input");
    input.type = "search";
    input.className = "wm-command-palette-input";
    input.placeholder = "Komut ara… (ör. önizleme, kaydet, export)";

    const list = doc.createElement("div");
    list.className = "wm-command-palette-list";

    const commands: CommandItem[] = [
      {
        label: "Kaydet",
        keywords: "save ctrl s",
        run: () => void editor.saveProject(),
      },
      {
        label: "Önizleme",
        keywords: "preview",
        run: () => editor.openPreviewOverlayPublic(),
      },
      {
        label: "JSON dışa aktar",
        keywords: "export json",
        run: () => editor.exportProjectToFile(),
      },
      {
        label: "Site ZIP dışa aktar",
        keywords: "export zip static",
        run: () => editor.exportStaticSiteToFile(false, false),
      },
      {
        label: "Site ZIP (yalnızca yayınlananlar)",
        keywords: "export zip published",
        run: () => editor.exportStaticSiteToFile(true, false),
      },
      {
        label: "Site ZIP (canlı veri)",
        keywords: "export zip api live",
        run: () => editor.exportStaticSiteToFile(false, true),
      },
      {
        label: "Projeyi doğrula",
        keywords: "validate validation",
        run: () => {
          const result = editor.validateProject();
          const doc = root.ownerDocument;
          if (result.valid) {
            ToastController.success(doc, "Doğrulama başarılı");
          } else {
            const first = result.errors[0]?.message ?? "Hata";
            ToastController.error(
              doc,
              getMessages().toast.validationFailed(result.errors.length) + `: ${first}`,
            );
          }
          editor.openProjectSettingsPublic?.();
        },
      },
      {
        label: "Proje ayarları",
        keywords: "settings ayarlar",
        run: () => editor.openProjectSettingsPublic?.(),
      },
      {
        label: "API bağlama rozetleri",
        keywords: "api badge debug bind",
        run: () => editor.toggleApiBindBadges(),
      },
      {
        label: "Editör karanlık mod",
        keywords: "dark theme chrome",
        run: () => editor.toggleEditorChromeDarkMode(),
      },
      {
        label: "Geri al",
        keywords: "undo",
        run: () => editor.undo(),
      },
      {
        label: "Yinele",
        keywords: "redo",
        run: () => editor.redo(),
      },
    ];

    const close = () => overlay.remove();

    const render = () => {
      list.replaceChildren();
      const q = input.value.trim().toLowerCase();
      const filtered = commands.filter((cmd) => {
        if (!q) return true;
        return (
          cmd.label.toLowerCase().includes(q) ||
          cmd.keywords?.toLowerCase().includes(q)
        );
      });

      for (const cmd of filtered) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "wm-command-palette-item";
        btn.textContent = cmd.label;
        btn.addEventListener("click", () => {
          close();
          cmd.run();
        });
        list.appendChild(btn);
      }
    };

    input.addEventListener("input", render);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    });

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) close();
    });

    dialog.append(input, list);
    overlay.appendChild(dialog);
    root.appendChild(overlay);
    render();
    input.focus();
  }
}
