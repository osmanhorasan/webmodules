/**
 * @fileoverview Stil bind anahtarı seçici (tema + API alanları)
 * @module ui/style-controls/style-bind-picker
 */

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

/** Senkron prompt tabanlı seçici (önerilen değerler listelenir) */
export function pickStyleBindKey(
  options: readonly StyleBindPickerOption[],
  current?: string,
): string | undefined {
  const hint = options.map((o) => `${o.value} (${o.label})`).join("\n");
  const raw = window.prompt(
    `Veri bağlama anahtarı:\n${hint}\n\nAnahtar girin veya boş bırakın:`,
    current ?? options[0]?.value ?? "",
  );
  if (raw === null) return undefined;
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}
