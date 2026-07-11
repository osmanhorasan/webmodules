/**
 * @fileoverview Merkezi UI metinleri — Türkçe
 * @module i18n/messages.tr
 */
export const messagesTr = {
  empty: {
    canvasTitle: "Sayfa boş",
    canvasDescription:
      "Sol panelden blok sürükleyin veya hızlı ekleme ile başlayın.",
    inspectorTitle: "Öğe seçilmedi",
    inspectorDescription:
      "Özellikleri düzenlemek için canvas'ta bir öğe seçin.",
    inspectorPageSettings: "Sayfa ayarları",
  },
  toast: {
    saved: "Proje kaydedildi",
    saveFailed: "Kayıt başarısız",
    saveFailedDetail: (reason: string) => `Kayıt başarısız: ${reason}`,
    exportedJson: "JSON dışa aktarıldı",
    exportedZip: "Site ZIP indirildi",
    exportedZipLive: "Site ZIP (canlı veri) indirildi",
    exportedZipLiveSummary: (
      pageCount: number,
      assetCount: number,
      endpointCount: number,
    ) =>
      `Site ZIP (canlı veri) — ${pageCount} sayfa, ${assetCount} medya, ${endpointCount} API endpoint`,
    exportedZipSummary: (pageCount: number, assetCount: number) =>
      `Site ZIP — ${pageCount} sayfa, ${assetCount} medya`,
    exportFailed: "Dışa aktarma başarısız",
    exportFailedDetail: (reason: string) => `Dışa aktarma başarısız: ${reason}`,
    exportPartial: (skipped: number) =>
      `${skipped} sayfa render edilemedi ve ZIP'e eklenmedi`,
    imported: "Proje içe aktarıldı",
    importFailed: "İçe aktarma başarısız",
    importFailedDetail: (reason: string) => `İçe aktarma başarısız: ${reason}`,
    importInvalidSchema: "Geçersiz proje JSON — metadata.name gerekli",
    dbLoadFailed: "Veritabanından proje yüklenemedi",
    dbLoadFailedDetail: (reason: string) =>
      `Veritabanından yükleme başarısız: ${reason}`,
    dbLoaded: "Proje veritabanından yüklendi",
    previewFailed: "Önizleme HTML üretilemedi",
    validationFailed: (count: number) =>
      `Doğrulama başarısız (${count} hata)`,
    deleted: "Öğe silindi",
    copied: "Panoya kopyalandı",
    pasted: "Yapıştırıldı",
    duplicated: "Öğe çoğaltıldı",
    schemaLoaded: (count: number) => `${count} alan yüklendi`,
    apiTestOk: (status: number, ms: number) =>
      `API testi başarılı (${status}, ${ms}ms)`,
    apiTestFail: "API testi başarısız",
    htmlImportDirectivesBlocked:
      "Ham @tailwind direktifi algılandı. Derlenmiş CSS yapıştırın (npx @tailwindcss/cli -o output.css).",
    htmlImportPreflightWarning:
      "CSS Tailwind Preflight / global reset gibi görünüyor; editör arayüzünü bozabilir. Utilities-only derleme önerilir.",
    htmlImportMissingCss:
      "HTML'de class var ama CSS yok. Utility stilleri için derlenmiş CSS yapıştırın veya Medya'dan global stil ekleyin.",
    htmlImportSuccess: "Component içe aktarıldı",
    htmlImportGlobalStyleRegistered: "CSS proje geneli stil olarak kaydedildi",
  },
  shortcuts: {
    title: "Klavye kısayolları",
  },
  topBar: {
    save: "Kaydet (Ctrl+S)",
    undo: "Geri al (Ctrl+Z)",
    redo: "Yinele (Ctrl+Y)",
    export: "Dışa aktar",
    import: "İçe aktar",
    preview: "Önizleme",
    settings: "Ayarlar",
    codeEditor: "Kod editörü",
    publish: "Yayınla",
    unpublish: "Yayından kaldır",
    pageSelect: "Sayfa seç",
    viewportWidth: "Önizleme genişliği",
    exportJson: "JSON proje",
    exportZip: "Site ZIP",
    exportZipPublished: "Site ZIP (yalnızca yayınlananlar)",
    exportZipLive: "Site ZIP (canlı veri)",
    statusDirty: "Kaydedilmedi",
    statusCurrent: "Güncel",
    statusJustSaved: "Az önce kaydedildi",
    statusMinutesAgo: (minutes: number) => `${minutes} dk önce kaydedildi`,
    statusHoursAgo: (hours: number) => `${hours} sa önce kaydedildi`,
  },
  locale: {
    label: "Dil",
    tr: "Türkçe",
    en: "English",
  },
  stylePanel: {
    empty: "Stil düzenlemek için bir öğe seçin.",
    breakpointAria: "Stil breakpoint",
    breakpointOverrideHint: "Bu ekran için kayıtlı özel stil var",
    breakpointDesktopHint: "Desktop için stil override düzenle",
    breakpointBaseTitle: "Web (tam genişlik)",
    breakpointBaseHint: "Tüm ekranlar için temel stil katmanı",
    breakpointMobileHint: "Mobil için stil override düzenle",
    breakpointTabletHint: "Tablet için stil override düzenle",
    resetField: "Sıfırla",
    modifiedField: "Bu katmanda özelleştirilmiş",
    modifiedSection: "Bu bölümde özelleştirilmiş alanlar var",
    inheritedField: "Üst katmandan miras alınıyor",
    uniformSpacing: "Tüm kenarlar",
    individualSpacing: "Kenar bazlı",
    bindField: "Veriye bağla",
    bindPickerTitle: "Veri bağlama",
    bindPickerDescription: "Stil alanını tema veya API verisine bağlayın.",
    bindPickerFieldLabel: "Bağlama anahtarı",
    bindPickerPlaceholder: "theme.primary veya api.price",
    bindPickerClear: "Bağlantıyı kaldır",
    bindPickerCreate: "Özel anahtar kullan",
    bindPickerConfirm: "Uygula",
    bindPickerCancel: "İptal",
    sections: {
      layout: "Düzen",
      size: "Boyut",
      spacing: "Boşluk",
      typography: "Tipografi",
      colors: "Arka plan",
      border: "Kenarlık",
      effects: "Efektler",
    },
    fields: {
      display: "Görünüm",
      position: "Konum",
      overflow: "Taşma",
      zIndex: "Z-index",
      width: "Genişlik",
      height: "Yükseklik",
      minWidth: "Min genişlik",
      maxWidth: "Max genişlik",
      minHeight: "Min yükseklik",
      maxHeight: "Max yükseklik",
      padding: "İç boşluk",
      margin: "Dış boşluk",
      fontSize: "Yazı boyutu",
      fontWeight: "Yazı kalınlığı",
      fontFamily: "Yazı tipi",
      lineHeight: "Satır yüksekliği",
      letterSpacing: "Harf aralığı",
      textAlign: "Hizalama",
      textDecoration: "Dekorasyon",
      color: "Yazı rengi",
      backgroundColor: "Arka plan rengi",
      borderRadius: "Köşe yuvarlaklığı",
      borderWidth: "Kenarlık kalınlığı",
      borderStyle: "Kenarlık stili",
      borderColor: "Kenarlık rengi",
      opacity: "Opaklık",
      boxShadow: "Gölge",
      cursor: "İmleç",
      gap: "Boşluk",
      rowGap: "Satır boşluğu",
      columnGap: "Sütun boşluğu",
      gridColumns: "Grid sütunları",
      gridRows: "Grid satırları",
      filter: "Filtre",
      transition: "Geçiş",
      transform: "Dönüşüm",
      alignLeft: "Sol",
      alignCenter: "Orta",
      alignRight: "Sağ",
      alignJustify: "İki yana",
      topLeft: "Sol üst",
      topRight: "Sağ üst",
      bottomRight: "Sağ alt",
      bottomLeft: "Sol alt",
      top: "Üst",
      right: "Sağ",
      bottom: "Alt",
      left: "Sol",
    },
  },
} as const;

type Widen<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends (...args: infer A) => string
      ? (...args: A) => string
      : T[K] extends object
        ? Widen<T[K]>
        : T[K];
};

export type Messages = Widen<typeof messagesTr>;

/** @deprecated `messagesTr` veya `getMessages()` kullanın */
export const messages = messagesTr;
