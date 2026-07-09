/**
 * @fileoverview Proje doğrulama sonuç paneli
 * @module panel/validation-results
 */
import type { ValidationResult } from "../../modules/validation/index";
import type Editor from "../editor/editor.controllers";
import { ensureWebmodulesStyles } from "../../styles/inject-styles";

export interface ValidationResultsMountOptions {
  readonly container: HTMLElement;
  readonly editor: Editor;
}

export interface ValidationResultsMountResult {
  readonly root: HTMLElement;
  refresh(result?: ValidationResult): void;
  destroy(): void;
}

export namespace ValidationResultsController {
  export function mount(
    options: ValidationResultsMountOptions,
  ): ValidationResultsMountResult {
    const doc = options.container.ownerDocument;
    ensureWebmodulesStyles(doc);

    const root = doc.createElement("div");
    root.className = "wm-validation-results";

    const title = doc.createElement("h3");
    title.className = "wm-persistence-title";
    title.textContent = "Doğrulama";

    const hint = doc.createElement("p");
    hint.className = "wm-persistence-hint";
    hint.textContent =
      "Proje şemasını kontrol eder. Kayıt ve içe aktarma öncesinde de çalışır.";

    const actions = doc.createElement("div");
    actions.className = "wm-validation-actions";

    const runBtn = doc.createElement("button");
    runBtn.type = "button";
    runBtn.className = "wm-top-bar-btn";
    runBtn.textContent = "Yeniden doğrula";

    const status = doc.createElement("p");
    status.className = "wm-validation-status";
    status.setAttribute("role", "status");

    const list = doc.createElement("ul");
    list.className = "wm-validation-list";

    actions.appendChild(runBtn);
    root.append(title, hint, actions, status, list);
    options.container.appendChild(root);

    const render = (result: ValidationResult) => {
      list.replaceChildren();
      if (result.valid) {
        status.textContent = "Hata yok — proje geçerli.";
        status.classList.remove("is-error");
        status.classList.add("is-ok");
        return;
      }

      status.textContent = `${result.errors.length} hata${
        result.warnings.length ? `, ${result.warnings.length} uyarı` : ""
      }`;
      status.classList.add("is-error");
      status.classList.remove("is-ok");

      for (const error of result.errors) {
        const item = doc.createElement("li");
        item.className = "wm-validation-item is-error";
        const field = error.field ? `[${error.field}] ` : "";
        const code = error.code ? ` (${error.code})` : "";
        item.textContent = `${field}${error.message}${code}`;
        list.appendChild(item);
      }

      for (const warning of result.warnings) {
        const item = doc.createElement("li");
        item.className = "wm-validation-item is-warning";
        const field = warning.field ? `[${warning.field}] ` : "";
        item.textContent = `${field}${warning.message}`;
        list.appendChild(item);
      }
    };

    const runValidation = () => {
      const result = options.editor.validateProject();
      render(result);
    };

    runBtn.addEventListener("click", runValidation);

    const onCompleted = () => {
      /* event payload Editor üzerinden gelir; yeniden validate et */
    };

    const unsubFailed = options.editor.on("validation:failed", ({ data }) => {
      const result = (data as { result?: ValidationResult })?.result;
      if (result) render(result);
    });
    const unsubCompleted = options.editor.on(
      "validation:completed",
      ({ data }) => {
        const result = (data as { result?: ValidationResult })?.result;
        if (result) render(result);
      },
    );

    status.textContent = "Henüz çalıştırılmadı.";
    void onCompleted;

    return {
      root,
      refresh(result) {
        if (result) render(result);
        else runValidation();
      },
      destroy() {
        unsubFailed?.();
        unsubCompleted?.();
        root.remove();
      },
    };
  }
}
