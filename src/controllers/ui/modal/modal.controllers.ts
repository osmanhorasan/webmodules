/**
 * @fileoverview Şema tabanlı genel modal UI
 * @module modal/controllers
 */
import type {
  ModalConfig,
  ModalField,
  ModalFieldOption,
  ModalHandle,
  ModalOpenOptions,
} from "../../../modules/ui/modal/index";

export const MODAL_ROOT_CLASS = "wm-modal-root" as const;
export const MODAL_OVERLAY_CLASS = "wm-modal-overlay" as const;
export const MODAL_DIALOG_CLASS = "wm-modal-dialog" as const;
export const MODAL_STYLES_ID = "wm-modal-styles" as const;

const MODAL_CSS = `
.${MODAL_ROOT_CLASS} {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.${MODAL_OVERLAY_CLASS} {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
}
.${MODAL_DIALOG_CLASS} {
  position: relative;
  z-index: 1;
  width: min(100%, 28rem);
  max-height: min(90vh, 40rem);
  overflow: auto;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
}
.wm-modal-header {
  padding: 1rem 1.25rem 0.5rem;
}
.wm-modal-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #111;
}
.wm-modal-description {
  margin: 0.375rem 0 0;
  font-size: 0.875rem;
  color: #666;
}
.wm-modal-body {
  padding: 0.75rem 1.25rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}
.wm-modal-field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.wm-modal-label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #333;
}
.wm-modal-hint {
  font-size: 0.75rem;
  color: #888;
}
.wm-modal-input,
.wm-modal-textarea,
.wm-modal-select {
  width: 100%;
  border: 1px solid #d0d0d0;
  border-radius: 6px;
  padding: 0.5rem 0.625rem;
  font: inherit;
  color: #111;
  background: #fff;
  box-sizing: border-box;
}
.wm-modal-input:focus,
.wm-modal-textarea:focus,
.wm-modal-select:focus {
  outline: none;
  border-color: #555;
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.08);
}
.wm-modal-input[readonly],
.wm-modal-textarea[readonly] {
  background: #f5f5f5;
  color: #666;
}
.wm-modal-textarea {
  min-height: 5rem;
  resize: vertical;
}
.wm-modal-checkbox-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.wm-modal-checkbox-row input {
  width: 1rem;
  height: 1rem;
}
.wm-modal-error {
  font-size: 0.75rem;
  color: #b42318;
}
.wm-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0 1.25rem 1.25rem;
}
.wm-modal-btn {
  border: 1px solid #d0d0d0;
  border-radius: 6px;
  padding: 0.5rem 0.875rem;
  font: inherit;
  cursor: pointer;
  background: #fff;
  color: #222;
}
.wm-modal-btn:hover {
  background: #f5f5f5;
}
.wm-modal-btn-primary {
  background: #222;
  border-color: #222;
  color: #fff;
}
.wm-modal-btn-primary:hover {
  background: #000;
}
.wm-modal-btn-danger {
  background: #b42318;
  border-color: #b42318;
  color: #fff;
}
.wm-modal-btn-danger:hover {
  background: #912018;
}
`;

let activeModal: HTMLElement | null = null;

function ensureModalStyles(doc: Document): void {
  if (doc.getElementById(MODAL_STYLES_ID)) return;

  const style = doc.createElement("style");
  style.id = MODAL_STYLES_ID;
  style.textContent = MODAL_CSS;
  doc.head.appendChild(style);
}

function resolveMountTarget(
  doc: Document,
  mountTarget?: HTMLElement | string,
): HTMLElement {
  if (!mountTarget) {
    return doc.body;
  }

  if (typeof mountTarget !== "string") {
    return mountTarget;
  }

  const el = doc.querySelector(mountTarget);
  if (!(el instanceof HTMLElement)) {
    throw new Error(`Modal mount target bulunamadı: ${mountTarget}`);
  }

  return el;
}

function getFieldValue(field: ModalField, input: HTMLElement): unknown {
  if (field.type === "boolean") {
    const checkbox = input as HTMLInputElement;
    return checkbox.checked;
  }

  if (field.type === "number") {
    const el = input as HTMLInputElement;
    return el.value === "" ? undefined : Number(el.value);
  }

  if (field.type === "select") {
    const select = input as HTMLSelectElement;
    const option = field.options?.find(
      (item: ModalFieldOption) => String(item.value) === select.value,
    );
    return option?.value ?? select.value;
  }

  return (input as HTMLInputElement | HTMLTextAreaElement).value;
}

function setFieldValue(
  field: ModalField,
  input: HTMLElement,
  value: unknown,
): void {
  if (field.type === "boolean") {
    (input as HTMLInputElement).checked = Boolean(value);
    return;
  }

  if (field.type === "number") {
    (input as HTMLInputElement).value =
      value === undefined || value === null ? "" : String(value);
    return;
  }

  if (field.type === "select") {
    (input as HTMLSelectElement).value = String(value ?? "");
    return;
  }

  (input as HTMLInputElement | HTMLTextAreaElement).value = String(value ?? "");
}

function createFieldControl(
  doc: Document,
  field: ModalField,
): { wrapper: HTMLElement; control: HTMLElement } {
  const wrapper = doc.createElement("div");
  wrapper.className = "wm-modal-field";
  wrapper.dataset.field = field.name;

  if (!field.hidden && field.type !== "boolean") {
    const label = doc.createElement("label");
    label.className = "wm-modal-label";
    label.textContent = field.label;
    label.htmlFor = `wm-modal-${field.name}`;
    wrapper.appendChild(label);
  }

  let control: HTMLElement;

  switch (field.type) {
    case "boolean": {
      const row = doc.createElement("div");
      row.className = "wm-modal-checkbox-row";
      const checkbox = doc.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = `wm-modal-${field.name}`;
      checkbox.className = "wm-modal-input";
      const text = doc.createElement("span");
      text.textContent = field.label;
      row.append(checkbox, text);
      wrapper.appendChild(row);
      control = checkbox;
      break;
    }
    case "textarea": {
      const textarea = doc.createElement("textarea");
      textarea.id = `wm-modal-${field.name}`;
      textarea.className = "wm-modal-textarea";
      textarea.placeholder = field.placeholder ?? "";
      textarea.readOnly = Boolean(field.readOnly);
      wrapper.appendChild(textarea);
      control = textarea;
      break;
    }
    case "select": {
      const select = doc.createElement("select");
      select.id = `wm-modal-${field.name}`;
      select.className = "wm-modal-select";
      select.disabled = Boolean(field.readOnly);
      for (const option of field.options ?? []) {
        const opt = doc.createElement("option");
        opt.value = String(option.value);
        opt.textContent = option.label;
        select.appendChild(opt);
      }
      wrapper.appendChild(select);
      control = select;
      break;
    }
    default: {
      const input = doc.createElement("input");
      input.id = `wm-modal-${field.name}`;
      input.className = "wm-modal-input";
      input.type = field.type === "number" ? "number" : "text";
      input.placeholder = field.placeholder ?? "";
      input.readOnly = Boolean(field.readOnly);
      wrapper.appendChild(input);
      control = input;
      break;
    }
  }

  if (field.description) {
    const hint = doc.createElement("p");
    hint.className = "wm-modal-hint";
    hint.textContent = field.description;
    wrapper.appendChild(hint);
  }

  const error = doc.createElement("p");
  error.className = "wm-modal-error";
  error.hidden = true;
  wrapper.appendChild(error);

  return { wrapper, control };
}

function collectValues(
  config: ModalConfig,
  controls: Map<string, HTMLElement>,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};

  for (const field of config.fields) {
    const control = controls.get(field.name);
    if (!control) continue;
    values[field.name] = getFieldValue(field, control);
  }

  return values;
}

function validateValues(
  config: ModalConfig,
  values: Record<string, unknown>,
  controls: Map<string, HTMLElement>,
): boolean {
  let valid = true;

  for (const field of config.fields) {
    const wrapper = controls.get(field.name)?.closest(".wm-modal-field") as
      | HTMLElement
      | null;
    const errorEl = wrapper?.querySelector(".wm-modal-error") as HTMLElement | null;
    const value = values[field.name];
    const isEmpty =
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "");

    if (field.required && isEmpty) {
      valid = false;
      if (errorEl) {
        errorEl.hidden = false;
        errorEl.textContent = `${field.label} zorunludur.`;
      }
      continue;
    }

    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = "";
    }
  }

  return valid;
}

export namespace ModalController {
  export function close(): void {
    activeModal?.remove();
    activeModal = null;
  }

  export function open<T extends Record<string, unknown> = Record<string, unknown>>(
    options: ModalOpenOptions<T>,
  ): ModalHandle {
    close();

    const mountTarget = resolveMountTarget(
      document,
      options.mountTarget,
    );
    const doc = mountTarget.ownerDocument;
    ensureModalStyles(doc);

    const { config } = options;
    const controls = new Map<string, HTMLElement>();

    const root = doc.createElement("div");
    root.className = MODAL_ROOT_CLASS;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");

    const overlay = doc.createElement("div");
    overlay.className = MODAL_OVERLAY_CLASS;

    const dialog = doc.createElement("div");
    dialog.className = MODAL_DIALOG_CLASS;

    const header = doc.createElement("div");
    header.className = "wm-modal-header";

    const title = doc.createElement("h2");
    title.className = "wm-modal-title";
    title.textContent = config.title;
    header.appendChild(title);

    if (config.description) {
      const description = doc.createElement("p");
      description.className = "wm-modal-description";
      description.textContent = config.description;
      header.appendChild(description);
    }

    const body = doc.createElement("form");
    body.className = "wm-modal-body";
    body.noValidate = true;

    for (const field of config.fields) {
      if (field.hidden) continue;

      const { wrapper, control } = createFieldControl(doc, field);
      const initial =
        options.initialValues?.[field.name] ??
        field.defaultValue;

      if (initial !== undefined) {
        setFieldValue(field, control, initial);
      }

      controls.set(field.name, control);
      body.appendChild(wrapper);
    }

    const footer = doc.createElement("div");
    footer.className = "wm-modal-footer";

    const cancelBtn = doc.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "wm-modal-btn";
    cancelBtn.textContent = config.cancelLabel ?? "İptal";

    const confirmBtn = doc.createElement("button");
    confirmBtn.type = "submit";
    confirmBtn.className = config.destructive
      ? "wm-modal-btn wm-modal-btn-danger"
      : "wm-modal-btn wm-modal-btn-primary";
    confirmBtn.textContent = config.confirmLabel ?? "Kaydet";

    footer.append(cancelBtn, confirmBtn);
    body.appendChild(footer);
    dialog.append(header, body);
    root.append(overlay, dialog);
    mountTarget.appendChild(root);
    activeModal = root;

    const dismiss = (cancelled = false) => {
      doc.removeEventListener("keydown", onKeyDown);
      close();
      if (cancelled) {
        options.onCancel?.();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismiss(true);
      }
    };

    const handleSubmit = async (event?: Event) => {
      event?.preventDefault();

      const values = collectValues(config, controls);
      if (!validateValues(config, values, controls)) {
        return;
      }

      await options.onSubmit({
        values: values as T,
        mode: config.mode ?? "custom",
      });

      dismiss(false);
    };

    overlay.addEventListener("click", () => dismiss(true));
    cancelBtn.addEventListener("click", () => dismiss(true));
    body.addEventListener("submit", (event) => {
      void handleSubmit(event);
    });

    doc.addEventListener("keydown", onKeyDown);

    (
      root.querySelector(".wm-modal-input:not([readonly])") as HTMLElement | null
    )?.focus();

    return {
      element: root,
      close: () => dismiss(true),
    };
  }
}
