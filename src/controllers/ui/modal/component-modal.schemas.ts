import type { ModalConfig } from "../../../modules/ui/modal/index";
import { COMPONENT_CATEGORY_MODAL_OPTIONS } from "../../../modules/component/index";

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
  ],
};
