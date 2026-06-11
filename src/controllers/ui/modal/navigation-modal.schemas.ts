import type { ModalConfig } from "../../../modules/ui/modal/index";

export const NAVIGATION_CREATE_MODAL: ModalConfig = {
  id: "navigation-create",
  mode: "create",
  title: "Yeni Navigation",
  confirmLabel: "Oluştur",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Ad", type: "string", required: true },
    {
      name: "type",
      label: "Tür",
      type: "select",
      defaultValue: "header",
      options: [
        { label: "Header", value: "header" },
        { label: "Footer", value: "footer" },
        { label: "Sidebar", value: "sidebar" },
        { label: "Tabs", value: "tabs" },
        { label: "Menu", value: "menu" },
      ],
    },
  ],
};

export const NAV_ITEM_MODAL: ModalConfig = {
  id: "nav-item",
  mode: "edit",
  title: "Menü Öğesi",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    { name: "label", label: "Etiket", type: "string", required: true },
    { name: "route", label: "Route", type: "path" },
    { name: "url", label: "URL", type: "string" },
    { name: "icon", label: "İkon", type: "string" },
    { name: "visible", label: "Görünür", type: "boolean", defaultValue: true },
  ],
};
