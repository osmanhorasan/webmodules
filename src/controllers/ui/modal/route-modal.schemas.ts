import type { ModalConfig } from "../../../modules/ui/modal/index";

export const ROUTE_CREATE_MODAL: ModalConfig = {
  id: "route-create",
  mode: "create",
  title: "Yeni Route",
  confirmLabel: "Oluştur",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Ad", type: "string", required: true },
    { name: "path", label: "Path", type: "path", required: true, placeholder: "/about" },
    { name: "pageId", label: "Sayfa ID", type: "string", placeholder: "page-about" },
    { name: "layoutId", label: "Layout ID", type: "string" },
    { name: "redirect", label: "Redirect", type: "path" },
    { name: "metaTitle", label: "Meta başlık", type: "string" },
  ],
};

export const ROUTE_EDIT_MODAL: ModalConfig = {
  id: "route-edit",
  mode: "edit",
  title: "Route Düzenle",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Ad", type: "string", required: true },
    { name: "path", label: "Path", type: "path", required: true },
    { name: "pageId", label: "Sayfa ID", type: "string" },
    { name: "layoutId", label: "Layout ID", type: "string" },
    { name: "redirect", label: "Redirect", type: "path" },
    { name: "metaTitle", label: "Meta başlık", type: "string" },
  ],
};

export const ROUTE_DELETE_MODAL: ModalConfig = {
  id: "route-delete",
  mode: "delete",
  title: "Route Sil",
  confirmLabel: "Sil",
  cancelLabel: "İptal",
  destructive: true,
  fields: [
    { name: "name", label: "Route", type: "string", readOnly: true },
    { name: "path", label: "Path", type: "path", readOnly: true },
  ],
};
