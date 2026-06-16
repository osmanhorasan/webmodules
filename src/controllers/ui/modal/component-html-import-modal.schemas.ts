import type { ModalConfig } from "../../../modules/ui/modal/index";
import { COMPONENT_CATEGORY_MODAL_OPTIONS } from "../../../modules/component/index";

export const COMPONENT_HTML_IMPORT_MODAL: ModalConfig = {
  id: "component-html-import",
  mode: "create",
  title: "HTML'den Component İçe Aktar",
  description:
    "Tailwind veya başka framework HTML'ini yapıştırın. Derlenmiş CSS dosyasını Medya panelinden proje geneline eklemeyi unutmayın.",
  confirmLabel: "İçe Aktar",
  cancelLabel: "İptal",
  fields: [
    { name: "name", label: "Ad", type: "string", required: true },
    {
      name: "category",
      label: "Kategori",
      type: "select",
      defaultValue: "content",
      options: COMPONENT_CATEGORY_MODAL_OPTIONS,
    },
    {
      name: "group",
      label: "Grup",
      type: "creatable-select",
      emptyOptionLabel: "Grup yok",
      createOptionLabel: "+ Yeni grup oluştur…",
      placeholder: "Örn. Blog, Kartlar",
      description: "Daha önce oluşturduğunuz bir grubu seçin veya yeni grup ekleyin (isteğe bağlı)",
      options: [],
    },
    {
      name: "html",
      label: "HTML",
      type: "textarea",
      required: true,
      placeholder: "<section class=\"...\">...</section>",
      description: "script, iframe ve event handler'lar güvenlik nedeniyle kaldırılır.",
    },
    {
      name: "openInEditor",
      label: "İçe aktardıktan sonra düzenleme modunda aç",
      type: "boolean",
      defaultValue: true,
    },
  ],
};
