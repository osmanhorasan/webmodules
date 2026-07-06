/**
 * @fileoverview Merkezi UI metinleri (i18n hazırlığı)
 * @module i18n/messages
 */
export const messages = {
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
    imported: "Proje içe aktarıldı",
    deleted: "Öğe silindi",
    copied: "Panoya kopyalandı",
    pasted: "Yapıştırıldı",
    duplicated: "Öğe çoğaltıldı",
    schemaLoaded: (count: number) => `${count} alan yüklendi`,
    apiTestOk: (status: number, ms: number) => `API testi başarılı (${status}, ${ms}ms)`,
    apiTestFail: "API testi başarısız",
  },
  shortcuts: {
    title: "Klavye kısayolları",
  },
} as const;
