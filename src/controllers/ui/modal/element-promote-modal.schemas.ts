import type { ModalConfig } from "../../../modules/ui/modal/index";
import { COMPONENT_CATEGORY_MODAL_OPTIONS } from "../../../modules/component/index";

export const SAVE_AS_COMPONENT_MODAL: ModalConfig = {
  id: "element-save-component",
  mode: "create",
  title: "Component Olarak Kaydet",
  description: "Seçili öğe yeniden kullanılabilir bir component olarak kütüphaneye eklenir.",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Component adı", type: "string", required: true },
    {
      name: "category",
      label: "Kategori",
      type: "select",
      defaultValue: "custom",
      options: COMPONENT_CATEGORY_MODAL_OPTIONS,
    },
    {
      name: "group",
      label: "Grup",
      type: "creatable-select",
      emptyOptionLabel: "Grup yok",
      createOptionLabel: "+ Yeni grup oluştur…",
      placeholder: "Yeni grup adı",
      description: "Daha önce oluşturduğunuz bir grubu seçin veya yeni grup ekleyin (isteğe bağlı)",
      options: [],
    },
    {
      name: "replaceOnPage",
      label: "Sayfadaki öğeyi component örneği ile değiştir",
      type: "boolean",
      defaultValue: true,
    },
  ],
};

export const SAVE_AS_LAYOUT_MODAL: ModalConfig = {
  id: "element-save-layout",
  mode: "create",
  title: "Layout Olarak Kaydet",
  description: "Seçili öğe yapısı yeni bir layout şablonu olarak kaydedilir.",
  confirmLabel: "Kaydet",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Layout adı", type: "string", required: true },
    { name: "description", label: "Açıklama", type: "textarea" },
    {
      name: "category",
      label: "Kategori",
      type: "select",
      defaultValue: "layout",
      options: COMPONENT_CATEGORY_MODAL_OPTIONS,
    },
    {
      name: "group",
      label: "Grup",
      type: "creatable-select",
      emptyOptionLabel: "Grup yok",
      createOptionLabel: "+ Yeni grup oluştur…",
      placeholder: "Yeni grup adı",
      description: "Daha önce oluşturduğunuz bir grubu seçin veya yeni grup ekleyin (isteğe bağlı)",
      options: [],
    },
    {
      name: "applyToCurrentPage",
      label: "Mevcut sayfaya bu layout'u uygula",
      type: "boolean",
      defaultValue: false,
    },
  ],
};
