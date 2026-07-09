import type { ModalConfig } from "../../../modules/ui/modal/index";

const METHOD_OPTIONS = [
  { label: "GET", value: "GET" },
  { label: "POST", value: "POST" },
  { label: "PUT", value: "PUT" },
  { label: "PATCH", value: "PATCH" },
  { label: "DELETE", value: "DELETE" },
] as const;

export const API_ENDPOINT_CREATE_MODAL: ModalConfig = {
  id: "api-endpoint-create",
  mode: "create",
  title: "Yeni API Endpoint",
  description: "İçerik API endpoint tanımı ekleyin.",
  confirmLabel: "Ekle",
  cancelLabel: "İptal",
  fields: [
    {
      name: "name",
      label: "Ad",
      type: "string",
      required: true,
      placeholder: "Ürün Listesi",
    },
    {
      name: "method",
      label: "Method",
      type: "select",
      required: true,
      defaultValue: "GET",
      options: [...METHOD_OPTIONS],
    },
    {
      name: "path",
      label: "Path",
      type: "string",
      required: true,
      placeholder: "/products",
    },
  ],
};

export const API_ENDPOINT_EDIT_MODAL: ModalConfig = {
  id: "api-endpoint-edit",
  mode: "edit",
  title: "Endpoint düzenle",
  description: "ID değiştirilemez; ad, method ve path güncellenir.",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    {
      name: "id",
      label: "ID",
      type: "string",
      required: true,
      readOnly: true,
    },
    {
      name: "name",
      label: "Ad",
      type: "string",
      required: true,
      placeholder: "Ürün Listesi",
    },
    {
      name: "method",
      label: "Method",
      type: "select",
      required: true,
      options: [...METHOD_OPTIONS],
    },
    {
      name: "path",
      label: "Path",
      type: "string",
      required: true,
      placeholder: "/products",
    },
  ],
};
