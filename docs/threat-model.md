# Threat model — @horasan/webmodules

Bu belge editör motorunun güvenlik sınırlarını özetler. Host uygulamalar kendi tehdit modellerini buna göre genişletmelidir.

## Güven sınırları

| Bölge | Güven | Not |
|-------|--------|-----|
| Host process + trusted `activate` | Tam güven | `defineExtension` ile gelen `activate`/`deactivate` host’ta çalışır |
| Worker sandbox (`pluginSource`) | Kısıtlı | Blob Worker + izin kapıları; `new Function` ile plugin kodu |
| Canvas / proje içeriği | Kullanıcı içeriği | HTML sanitize + stil/script asset enjeksiyonu |
| Simülatör iframe | İzole önizleme | Varsayılan: `sandbox="allow-scripts allow-same-origin allow-forms"`. Sıkı mod: `features.strictPreviewIsolation: true` → `allow-same-origin` yok |
| Demo sunucu (`npm run serve`) | Geliştirme | CORS açık; **yalnızca geliştirme**. Üretimde `WM_API_KEY` + HTTPS / kendi API |

## Extension integrity

- Yeni paketler **SHA-256** etiketi kullanır: `sha256:<hex>:<byteLength>`.
- Eski `sha256-fnv1a:…` etiketleri yalnızca doğrulama geriye uyumu için okunur.
- Manifest’te `integrity` varsa kurulumda varsayılan **zorunlu** (`requireIntegrity` false ile yumuşatılabilir).
- Activate yolunda uyuşmazlık → toast + aktivasyon iptali.

## Sandbox izinleri

`permissions` boş plugin/bundle için open-world yetki **verilmez**. Açıkça istenmeli:

- `panels`, `toolbar`, `hooks`, `blocks`

Panel HTML’i script/iframe/object/embed ve `javascript:` URL’lerinden arındırılır (regex; DOMPurify kadar güçlü değildir). HTML içe aktarım tag/attribute allowlist’i `src/controllers/html/html-sanitize.config.ts` içindedir (`DENIED_HTML_TAGS`, `ALLOWED_HTML_TAGS`).

## Host sorumlulukları

1. Yalnızca güvendiğiniz kaynaktan `.wmkit` / registry paketi kurun.
2. Trusted plugin’leri kod incelemesi olmadan çalıştırmayın.
3. Production persistence sunucusunu auth + HTTPS ile yayınlayın.
4. Kullanıcı HTML import’unu kendi CSP politikanızla sınırlayın. Tag/attribute allowlist: [`html-sanitize.config.ts`](../src/controllers/html/html-sanitize.config.ts).

## Simülatör sandbox modları

| Mod | `EditorOptions` | Sandbox token'ları | Önizleme |
|-----|-----------------|-------------------|----------|
| Varsayılan (2.x+) | `strictPreviewIsolation` yok veya `false` | `allow-scripts allow-same-origin allow-forms` | `contentDocument` enjeksiyonu, canlı veri bağlama |
| Sıkı (opt-in) | `features.strictPreviewIsolation: true` | `allow-scripts allow-forms` | Same-origin kapalı; bazı canlı önizleme özellikleri kısıtlanabilir |

3.0'da varsayılan modun sıkılaştırılması ayrıca değerlendirilebilir; 2.x tüketicileri kırılmaz.

## Bilinen sınırlar

- Varsayılan modda `allow-same-origin` + scripts: iframe içi dokümana erişim için gerekli; tam “null origin” izolasyonu değildir. Sıkı mod bunu azaltır ancak tüm özellikler korunmayabilir.
- Proje script asset’leri önizlemede çalışabilir — bu bilinçli bir özelliktir, sandbox değildir.
