# Güvenlik politikası

## Raporlama

Güvenlik açıklarını **GitHub Security Advisories** veya [Issues](https://github.com/osmanhorasan/webmodules/issues) üzerinden gizli bildirin. Kamuya açık issue açmayın.

## Kapsam

- `@horasan/webmodules` npm paketi (editör motoru, extension runtime, simülatör)
- Resmi örnekler ve demo `server/` (geliştirme amaçlı)

Host uygulamanızın kendi API, auth ve CSP politikaları sizin sorumluluğunuzdadır.

## Özet

| Konu | Davranış |
|------|----------|
| Extension `activate` | Host process'te güvenilir kod |
| Plugin worker | Blob sandbox + izin kapıları |
| HTML import | Tag/attribute allowlist, `@tailwind` engeli |
| Simülatör | Varsayılan: `allow-same-origin`; sıkı mod: `features.strictPreviewIsolation` |
| Demo sunucu | CORS açık — **üretimde kullanmayın** |

Ayrıntılar: [threat-model.md](docs/threat-model.md).

## Desteklenen sürümler

| Sürüm | Destek |
|-------|--------|
| 3.x | Aktif |
| 2.x | Kritik yamalar (sınırlı) |
| &lt; 2.0 | Desteklenmiyor |
