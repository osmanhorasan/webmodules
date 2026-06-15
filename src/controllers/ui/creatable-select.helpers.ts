/**
 * @fileoverview Mevcut seçeneklerden seçim + yeni değer oluşturma kontrolü
 * @module ui/creatable-select
 */

export const CREATABLE_SELECT_CREATE_VALUE = "__wm_new_group__" as const;

export interface CreatableSelectConfig {
  readonly emptyOptionLabel?: string;
  readonly createOptionLabel?: string;
  readonly placeholder?: string;
  readonly options?: readonly { readonly label: string; readonly value: string }[];
}

export interface CreatableSelectClassNames {
  readonly wrap: string;
  readonly select: string;
  readonly input: string;
}

const DEFAULT_CLASS_NAMES: CreatableSelectClassNames = {
  wrap: "wm-creatable-select",
  select: "wm-creatable-select-native",
  input: "wm-creatable-select-custom",
};

export function createCreatableSelectControl(
  doc: Document,
  config: CreatableSelectConfig,
  classNames: CreatableSelectClassNames = DEFAULT_CLASS_NAMES,
): HTMLElement {
  const wrap = doc.createElement("div");
  wrap.className = classNames.wrap;

  const select = doc.createElement("select");
  select.className = classNames.select;

  const emptyOpt = doc.createElement("option");
  emptyOpt.value = "";
  emptyOpt.textContent = config.emptyOptionLabel ?? "Seçin";
  select.appendChild(emptyOpt);

  for (const option of config.options ?? []) {
    const opt = doc.createElement("option");
    opt.value = option.value;
    opt.textContent = option.label;
    select.appendChild(opt);
  }

  const createOpt = doc.createElement("option");
  createOpt.value = CREATABLE_SELECT_CREATE_VALUE;
  createOpt.textContent = config.createOptionLabel ?? "+ Yeni oluştur…";
  select.appendChild(createOpt);

  const input = doc.createElement("input");
  input.type = "text";
  input.className = classNames.input;
  input.placeholder = config.placeholder ?? "";
  input.hidden = true;

  const syncVisibility = () => {
    const creating = select.value === CREATABLE_SELECT_CREATE_VALUE;
    input.hidden = !creating;
    if (creating) {
      input.focus();
    }
  };

  select.addEventListener("change", syncVisibility);
  wrap.append(select, input);
  return wrap;
}

export function readCreatableSelectValue(control: HTMLElement): string {
  const select = control.querySelector("select");
  const input = control.querySelector("input");
  if (!(select instanceof HTMLSelectElement) || !(input instanceof HTMLInputElement)) {
    return "";
  }

  if (select.value === CREATABLE_SELECT_CREATE_VALUE) {
    return input.value.trim();
  }

  return select.value.trim();
}

export function writeCreatableSelectValue(
  control: HTMLElement,
  value: unknown,
  knownValues: readonly string[],
): void {
  const select = control.querySelector("select");
  const input = control.querySelector("input");
  if (!(select instanceof HTMLSelectElement) || !(input instanceof HTMLInputElement)) {
    return;
  }

  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    select.value = "";
    input.value = "";
    input.hidden = true;
    return;
  }

  const existing = knownValues.find(
    (item) => item.localeCompare(trimmed, "tr", { sensitivity: "accent" }) === 0,
  );

  if (existing) {
    select.value = existing;
    input.value = "";
    input.hidden = true;
    return;
  }

  select.value = CREATABLE_SELECT_CREATE_VALUE;
  input.value = trimmed;
  input.hidden = false;
}

export function bindCreatableSelectEvents(
  control: HTMLElement,
  onChange: () => void,
): void {
  const select = control.querySelector("select");
  const input = control.querySelector("input");
  select?.addEventListener("change", onChange);
  input?.addEventListener("input", onChange);
}
