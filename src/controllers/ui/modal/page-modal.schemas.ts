/**
 * @fileoverview Sayfa işlemleri için hazır modal şemaları
 * @module modal/page-schemas
 */
import type { ModalConfig } from "../../../modules/ui/modal/index";

export const PAGE_CREATE_MODAL: ModalConfig = {
  id: "page-create",
  mode: "create",
  title: "Yeni Sayfa",
  description: "Sayfa bilgilerini girin.",
  confirmLabel: "Oluştur",
  cancelLabel: "İptal",
  fields: [
    {
      name: "title",
      label: "Başlık",
      type: "string",
      required: true,
      placeholder: "Ana Sayfa",
    },
    {
      name: "name",
      label: "Slug",
      type: "string",
      placeholder: "ana-sayfa",
      description: "Boş bırakılırsa başlıktan üretilir.",
    },
    {
      name: "route",
      label: "Route",
      type: "path",
      required: true,
      placeholder: "/",
      defaultValue: "/",
    },
  ],
};

export const PAGE_EDIT_MODAL: ModalConfig = {
  id: "page-edit",
  mode: "edit",
  title: "Sayfayı Düzenle",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    {
      name: "title",
      label: "Başlık",
      type: "string",
      required: true,
    },
    {
      name: "name",
      label: "Slug",
      type: "string",
      required: true,
    },
    {
      name: "route",
      label: "Route",
      type: "path",
      required: true,
    },
  ],
};

export const PAGE_DELETE_MODAL: ModalConfig = {
  id: "page-delete",
  mode: "delete",
  title: "Sayfayı Sil",
  description: "Bu sayfa kalıcı olarak silinecek.",
  confirmLabel: "Sil",
  cancelLabel: "İptal",
  destructive: true,
  fields: [
    {
      name: "title",
      label: "Sayfa",
      type: "string",
      readOnly: true,
    },
    {
      name: "route",
      label: "Route",
      type: "path",
      readOnly: true,
    },
  ],
};
