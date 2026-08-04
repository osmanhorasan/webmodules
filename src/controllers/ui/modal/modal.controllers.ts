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
import { THEME_SCOPE_CLASS } from "../../theme/theme-runtime.controllers";
import { ensureWebmodulesStyles } from "../../../styles/inject-styles";
import {
  bindCreatableSelectEvents,
  createCreatableSelectControl,
  readCreatableSelectValue,
  writeCreatableSelectValue,
} from "../creatable-select.helpers";

export const MODAL_ROOT_CLASS = "wm-modal-root" as const;
export const MODAL_OVERLAY_CLASS = "wm-modal-overlay" as const;
export const MODAL_DIALOG_CLASS = "wm-modal-dialog" as const;
export const MODAL_STYLES_ID = "wm-modal-styles" as const;


let activeModal: HTMLElement | null = null;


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

  if (field.type === "creatable-select") {
    return readCreatableSelectValue(input);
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

  if (field.type === "creatable-select") {
    writeCreatableSelectValue(
      input,
      value,
      (field.options ?? []).map((option) => String(option.value)),
    );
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
    case "creatable-select": {
      const creatable = createCreatableSelectControl(
        doc,
        {
          emptyOptionLabel: field.emptyOptionLabel,
          createOptionLabel: field.createOptionLabel,
          placeholder: field.placeholder,
          options: (field.options ?? []).map((option) => ({
            label: option.label,
            value: String(option.value),
          })),
        },
        {
          wrap: "wm-modal-creatable-select",
          select: "wm-modal-select",
          input: "wm-modal-input wm-modal-creatable-select-custom",
        },
      );
      creatable.id = `wm-modal-${field.name}`;
      wrapper.appendChild(creatable);
      control = creatable;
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
    ensureWebmodulesStyles(doc);

    const { config } = options;
    const controls = new Map<string, HTMLElement>();

    const root = doc.createElement("div");
    root.className = `${MODAL_ROOT_CLASS} ${THEME_SCOPE_CLASS}`;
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

    const fieldSync = options.fieldSync;
    if (fieldSync) {
      const touchedTargets = new Set<string>();
      const sourceField = config.fields.find(
        (field) => field.name === fieldSync.source,
      );
      const sourceControl = controls.get(fieldSync.source);

      const readStringValues = (): Record<string, string> => {
        const values: Record<string, string> = {};
        for (const field of config.fields) {
          const control = controls.get(field.name);
          if (!control) continue;
          values[field.name] = String(getFieldValue(field, control) ?? "");
        }
        return values;
      };

      const applySync = () => {
        if (!sourceField || !sourceControl) return;
        const sourceValue = String(
          getFieldValue(sourceField, sourceControl) ?? "",
        );
        const all = readStringValues();
        for (const [targetName, derive] of Object.entries(fieldSync.targets)) {
          if (touchedTargets.has(targetName)) continue;
          const targetField = config.fields.find(
            (field) => field.name === targetName,
          );
          const targetControl = controls.get(targetName);
          if (!targetField || !targetControl || targetField.readOnly) continue;
          setFieldValue(targetField, targetControl, derive(sourceValue, all));
        }
      };

      for (const [targetName] of Object.entries(fieldSync.targets)) {
        const targetControl = controls.get(targetName);
        if (!(targetControl instanceof HTMLElement)) continue;
        const markTouched = () => {
          touchedTargets.add(targetName);
        };
        targetControl.addEventListener("input", markTouched);
        targetControl.addEventListener("change", markTouched);
      }

      sourceControl?.addEventListener("input", applySync);
      sourceControl?.addEventListener("change", applySync);
      if (fieldSync.applyOnOpen !== false) {
        applySync();
      }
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
      if (confirmBtn.disabled) return;

      const values = collectValues(config, controls);
      if (!validateValues(config, values, controls)) {
        return;
      }

      // Çift tıklama / Enter+click: onSubmit bir kez çalışsın
      confirmBtn.disabled = true;
      cancelBtn.disabled = true;

      try {
        await options.onSubmit({
          values: values as T,
          mode: config.mode ?? "custom",
        });
        dismiss(false);
      } catch (error) {
        confirmBtn.disabled = false;
        cancelBtn.disabled = false;
        throw error;
      }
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
