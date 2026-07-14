import type { ModalConfig } from "../../../modules/ui/modal/index";
import { COMPONENT_CATEGORY_MODAL_OPTIONS } from "../../../modules/component/index";

export const COMPONENT_HTML_IMPORT_MODAL: ModalConfig = {
  id: "component-html-import",
  mode: "create",
  title: "HTML'den Component İçe Aktar",
  description:
    "Tailwind veya başka framework HTML'ini yapıştırın. Derlenmiş CSS'i (CLI çıktısı) aşağıya ekleyin — ham @tailwind direktifi kabul edilmez. Mümkünse utilities-only / Preflight kapalı derleme kullanın.",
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
      description:
        "Daha önce oluşturduğunuz bir grubu seçin veya yeni grup ekleyin (isteğe bağlı)",
      options: [],
    },
    {
      name: "html",
      label: "HTML",
      type: "textarea",
      required: true,
      placeholder: '<section class="rounded-xl p-6 ...">...</section>',
      description:
        "script, iframe ve event handler'lar güvenlik nedeniyle kaldırılır.",
    },
    {
      name: "css",
      label: "Derlenmiş CSS (Tailwind output)",
      type: "textarea",
      required: false,
      placeholder:
        ".rounded-xl { border-radius: 0.75rem; }\n.p-6 { padding: 1.5rem; }",
      description:
        "npx @tailwindcss/cli ile üretilmiş CSS. @tailwind base/components/utilities yazmayın. HTML içindeki <style> blokları da otomatik birleştirilir.",
    },
    {
      name: "alsoRegisterGlobalStyle",
      label: "CSS'i proje geneli stil asset olarak da kaydet",
      type: "boolean",
      defaultValue: false,
      description:
        "Ortak design kitleri için Medya + global stil listesine ekler (tüm sayfalarda yüklenir).",
    },
    {
      name: "openInEditor",
      label: "İçe aktardıktan sonra düzenleme modunda aç",
      type: "boolean",
      defaultValue: true,
    },
  ],
};
