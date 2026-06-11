import type { ModalConfig } from "../../../modules/ui/modal/index";

export const COMPONENT_CREATE_MODAL: ModalConfig = {
  id: "component-create",
  mode: "create",
  title: "Yeni Component",
  confirmLabel: "Oluştur",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Ad", type: "string", required: true },
    {
      name: "category",
      label: "Kategori",
      type: "select",
      defaultValue: "custom",
      options: [
        { label: "Custom", value: "custom" },
        { label: "Layout", value: "layout" },
        { label: "Form", value: "form" },
        { label: "Media", value: "media" },
      ],
    },
  ],
};
