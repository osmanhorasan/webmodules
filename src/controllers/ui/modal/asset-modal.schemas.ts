import type { ModalConfig } from "../../../modules/ui/modal/index";

export const ASSET_EDIT_MODAL: ModalConfig = {
  id: "asset-edit",
  mode: "edit",
  title: "Medya Düzenle",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Ad", type: "string", required: true },
    {
      name: "type",
      label: "Tür",
      type: "select",
      options: [
        { label: "Görsel", value: "image" },
        { label: "Video", value: "video" },
        { label: "Ses", value: "audio" },
        { label: "Stil", value: "style" },
        { label: "Script", value: "script" },
        { label: "Font", value: "font" },
        { label: "Diğer", value: "other" },
      ],
    },
    { name: "alt", label: "Alt metin", type: "string" },
    { name: "description", label: "Açıklama", type: "textarea" },
  ],
};

export const ASSET_DELETE_MODAL: ModalConfig = {
  id: "asset-delete",
  mode: "delete",
  title: "Medyayı Sil",
  description: "Bu medya kalıcı olarak silinecek.",
  confirmLabel: "Sil",
  cancelLabel: "İptal",
  destructive: true,
  fields: [
    { name: "name", label: "Ad", type: "string", readOnly: true },
    { name: "type", label: "Tür", type: "string", readOnly: true },
  ],
};
