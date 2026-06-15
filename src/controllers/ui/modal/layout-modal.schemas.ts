import type { ModalConfig } from "../../../modules/ui/modal/index";
import { COMPONENT_CATEGORY_MODAL_OPTIONS } from "../../../modules/component/index";

export const LAYOUT_CREATE_MODAL: ModalConfig = {
  id: "layout-create",
  mode: "create",
  title: "Yeni Layout",
  confirmLabel: "Oluştur",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Ad", type: "string", required: true, placeholder: "Ana Layout" },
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
      name: "template",
      label: "Şablon",
      type: "select",
      defaultValue: "blank",
      options: [
        { label: "Boş", value: "blank" },
        { label: "Header + Main + Footer", value: "hmf" },
        { label: "Sidebar + Main", value: "sidebar" },
      ],
    },
  ],
};

export const LAYOUT_DELETE_MODAL: ModalConfig = {
  id: "layout-delete",
  mode: "delete",
  title: "Layout Sil",
  confirmLabel: "Sil",
  cancelLabel: "İptal",
  destructive: true,
  fields: [
    { name: "name", label: "Layout", type: "string", readOnly: true },
  ],
};
