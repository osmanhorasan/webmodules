import type { ModalConfig } from "../../../modules/ui/modal/index";

export const THEME_FAMILY_CREATE_MODAL: ModalConfig = {
  id: "theme-family-create",
  mode: "create",
  title: "Yeni tema ailesi",
  description:
    "Primary renkten Açık + Koyu çift otomatik üretilir. Sonra Renkler panelinden ince ayar yapabilirsiniz.",
  confirmLabel: "Oluştur",
  cancelLabel: "İptal",
  fields: [
    {
      name: "name",
      label: "Ad",
      type: "string",
      required: true,
      placeholder: "Örn. Emerald",
    },
    {
      name: "primary",
      label: "Primary / Swatch rengi",
      type: "string",
      required: true,
      defaultValue: "#16a34a",
      placeholder: "#16a34a",
      description: "Hex renk (örn. #dc2626). Aile swatch’ı ve primary token buradan türetilir.",
    },
  ],
};
