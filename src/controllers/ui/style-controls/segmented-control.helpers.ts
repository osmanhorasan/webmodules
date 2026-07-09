/**
 * @fileoverview İkon tabanlı segmented control
 * @module ui/style-controls/segmented-control
 */

export interface SegmentOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: string;
}

export interface SegmentedControlOptions {
  readonly doc: Document;
  readonly name: string;
  readonly options: readonly SegmentOption[];
  readonly value?: string;
  readonly allowEmpty?: boolean;
  readonly ariaLabel: string;
  readonly onChange: (value: string) => void;
}

export interface SegmentedControlResult {
  readonly root: HTMLElement;
  readValue(): string;
  writeValue(value: string): void;
  setDisabled(disabled: boolean): void;
}

export function createSegmentedControl(
  options: SegmentedControlOptions,
): SegmentedControlResult {
  const { doc } = options;
  const root = doc.createElement("div");
  root.className = "wm-sp-segment";
  root.setAttribute("role", "radiogroup");
  root.setAttribute("aria-label", options.ariaLabel);

  const buttons: HTMLButtonElement[] = [];
  let currentValue = options.value ?? "";

  const syncActive = () => {
    for (const btn of buttons) {
      const active = btn.dataset.value === currentValue;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    }
  };

  const setValue = (value: string) => {
    if (!options.allowEmpty && !value) return;
    if (options.allowEmpty && currentValue === value) {
      currentValue = "";
      options.onChange("");
      syncActive();
      return;
    }
    currentValue = value;
    options.onChange(value);
    syncActive();
  };

  for (const opt of options.options) {
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "wm-sp-segment-btn";
    btn.dataset.value = opt.value;
    btn.title = opt.label;
    btn.setAttribute("aria-label", opt.label);
    btn.innerHTML = opt.icon ?? opt.label;
    btn.addEventListener("click", () => setValue(opt.value));
    root.appendChild(btn);
    buttons.push(btn);
  }

  root.addEventListener("keydown", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement) || !buttons.includes(target)) return;
    const index = buttons.indexOf(target);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      buttons[(index + 1) % buttons.length]?.focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      buttons[(index - 1 + buttons.length) % buttons.length]?.focus();
    }
  });

  syncActive();

  return {
    root,
    readValue: () => currentValue,
    writeValue(value: string) {
      currentValue = value;
      syncActive();
    },
    setDisabled(disabled: boolean) {
      for (const btn of buttons) {
        btn.disabled = disabled;
      }
    },
  };
}
