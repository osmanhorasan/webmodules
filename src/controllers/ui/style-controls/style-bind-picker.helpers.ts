/**
 * @fileoverview Stil bind anahtarı seçici (tema + API alanları)
 * @module ui/style-controls/style-bind-picker
 */
import { getMessages } from "../../../i18n";
import { ModalController } from "../modal/modal.controllers";

export interface StyleBindPickerOption {
  readonly label: string;
  readonly value: string;
}

export function buildDefaultStyleBindOptions(
  apiFieldPaths: readonly string[] = [],
): StyleBindPickerOption[] {
  const options: StyleBindPickerOption[] = [
    { label: "Tema · primary", value: "theme.primary" },
    { label: "Tema · secondary", value: "theme.secondary" },
    { label: "Tema · background", value: "theme.background" },
  ];
  for (const path of apiFieldPaths) {
    if (!path.trim()) continue;
    options.push({ label: `API · ${path}`, value: `api.${path}` });
  }
  return options;
}

export type StyleBindPickerResult = string | undefined | null;

export interface OpenStyleBindPickerModalOptions {
  readonly mountTarget?: HTMLElement | string;
  readonly bindOptions: readonly StyleBindPickerOption[];
  readonly current?: string;
}

/** Modal ile bind anahtarı seçimi; `null` = iptal, `undefined` = bağlantıyı kaldır */
export function openStyleBindPickerModal(
  options: OpenStyleBindPickerModalOptions,
): Promise<StyleBindPickerResult> {
  const m = getMessages().stylePanel;

  return new Promise((resolve) => {
    ModalController.open<{ bindKey: string }>({
      mountTarget: options.mountTarget,
      config: {
        title: m.bindPickerTitle,
        description: m.bindPickerDescription,
        fields: [
          {
            name: "bindKey",
            label: m.bindPickerFieldLabel,
            type: "creatable-select",
            placeholder: m.bindPickerPlaceholder,
            emptyOptionLabel: m.bindPickerClear,
            createOptionLabel: m.bindPickerCreate,
            options: options.bindOptions.map((o) => ({
              label: `${o.label} (${o.value})`,
              value: o.value,
            })),
          },
        ],
        confirmLabel: m.bindPickerConfirm,
        cancelLabel: m.bindPickerCancel,
      },
      initialValues: { bindKey: options.current ?? "" },
      onSubmit: ({ values }) => {
        const raw = String(values.bindKey ?? "").trim();
        resolve(raw === "" ? undefined : raw);
      },
      onCancel: () => resolve(null),
    });
  });
}

/** @deprecated openStyleBindPickerModal kullanın */
export function pickStyleBindKey(
  options: readonly StyleBindPickerOption[],
  current?: string,
): string | undefined {
  void options;
  void current;
  return undefined;
}
