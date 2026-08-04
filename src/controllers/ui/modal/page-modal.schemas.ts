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
      required: false,
      placeholder: "/sayfa-adi",
      description: "Boş bırakılırsa slug’dan üretilir (örn. /bloghome).",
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

export const PAGE_FOLDER_CREATE_MODAL: ModalConfig = {
  id: "page-folder-create",
  mode: "create",
  title: "Yeni Klasör",
  description: "Sayfaları gruplamak için bir klasör oluşturun.",
  confirmLabel: "Oluştur",
  cancelLabel: "İptal",
  fields: [
    {
      name: "name",
      label: "Klasör adı",
      type: "string",
      required: true,
      placeholder: "About",
    },
  ],
};

export const PAGE_FOLDER_EDIT_MODAL: ModalConfig = {
  id: "page-folder-edit",
  mode: "edit",
  title: "Klasörü Düzenle",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    {
      name: "name",
      label: "Klasör adı",
      type: "string",
      required: true,
    },
  ],
};

export const PAGE_FOLDER_DELETE_MODAL: ModalConfig = {
  id: "page-folder-delete",
  mode: "delete",
  title: "Klasörü Sil",
  description:
    "Klasör ve içindeki tüm alt klasörler ile sayfalar kalıcı olarak silinir.",
  confirmLabel: "Sil",
  cancelLabel: "İptal",
  destructive: true,
  fields: [
    {
      name: "name",
      label: "Klasör",
      type: "string",
      readOnly: true,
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
