# AI Handoff — @horasan/webmodules

Bu dosya, projede yapılan işleri ve devam ederken bilinmesi gerekenleri özetler. Yeni bir AI asistan veya geliştirici için başlangıç noktasıdır.

**Son güncelleme:** 2026-09-02  
**Aktif dal:** `master` (PR #7 merge edildi)  
**Paket sürümü:** `@horasan/webmodules` **3.0.0** · `@horasan/webmodules-react` **3.0.0**

---

## Proje nedir?

JSON/HTML tabanlı görsel web editörü motoru. Host uygulamalara (vanilla JS, React, Vite, Next) gömülür. npm scope: `@horasan/webmodules`.

**Host sözleşmesi (kırılmamalı):**

- `Editor` sınıfı — `new Editor({ container, project, ... })`
- `editor.destroy()` — cleanup (React StrictMode dahil)
- `editor.exportProject()` / `importProject()`
- `PersistenceController` — localStorage / dosya / opsiyonel API
- `defineExtension` — UI kit / extension paketleri

---

## Kronoloji (ne yapıldı?)

### 1. Editor 2.x extract (PR #1–#6, merge)

- `editor.controllers.ts` parçalandı; helper dosyalarına toolbar, modal, TopBar, canvas, asset, onboarding vb. taşındı.
- **Hedef satır bandı (2500–3500) tutulmadı** — sınıf hâlâ ~6500 satır; CHANGELOG’da “facade freeze” notu var. Zorunlu küçültme yapılmadı.
- Host sözleşmesi korundu.

### 2. NPM tam ürün fazları 7–14 (PR #7, merge)

Plan: `.cursor/plans/npm_tam_ürün_fazları_9d07726d.plan.md` (**düzenleme — referans only**)

| Faz | Durum | Özet |
|-----|--------|------|
| 7 E2E | ✅ | Playwright, `e2e/`, 9 senaryo, CI, `docs/testing.md` |
| 8 Örnekler | ✅ | `examples/vanilla-vite`, `examples/react-vite`, README Examples |
| 9 React | ✅ | `packages/webmodules-react` — `useEditor`, `useEditorProject` |
| 10 Dokümantasyon | ✅ | api-reference, integration-*, troubleshooting, SECURITY, SUPPORT |
| 11 Güvenlik | ✅ | `features.strictPreviewIsolation`, `simulator-sandbox.helpers.ts` |
| 12 3.0 | ✅ | Sürüm 3.0.0, `migration-3.0.md`, DEPRECATIONS (deep import yok) |
| 13 Release | ✅ | `release.yml`, `prepublish:check`, PUBLISH.md |
| 14 Polish | ✅ | Issue şablonları, `bundle-size.md`, coverage include genişlemesi |

**Commit:** `b5072fb` — `feat: ship npm product phases 7-14 (e2e, examples, react, docs, 3.0)`  
**PR:** https://github.com/osmanhorasan/webmodules/pull/7 (merged)

---

## Repo yapısı (önemli yollar)

```
webmodules/
├── src/                          # Kaynak (TypeScript)
│   ├── controllers/editor/       # Editor facade (~6500 satır) + extract helpers
│   ├── controllers/simulator/    # Önizleme iframe; sandbox helper
│   └── modules/editor/           # EditorOptions, tipler
├── packages/webmodules-react/    # Workspace: React hook paketi
├── e2e/                          # Playwright host contract testleri
├── examples/
│   ├── vanilla-vite/             # Minimal host örneği
│   ├── react-vite/               # useEditor örneği
│   └── acme-ui-kit/              # Extension örneği
├── docs/                         # Ürün dokümantasyonu
├── .github/workflows/
│   ├── ci.yml                    # test + build + smoke + coverage + e2e
│   └── release.yml               # workflow_dispatch → npm publish + provenance
└── server/                       # Demo persistence/registry (dev only)
```

---

## Komutlar

```bash
# Kök (Windows'ta gerekirse tam yol: "C:\Program Files\nodejs\npm.cmd")
npm install
npm run build
npm test                    # Vitest ~260 test
npm run smoke:package
npm run test:e2e            # pretest:e2e → playwright install chromium
npm run prepublish:check    # Hepsi birden (yayın öncesi)

# Demo sunucu (persistence/registry, dev)
npm run serve               # http://localhost:3920

# Örnek host (önce kökte build)
cd examples/vanilla-vite && npm install && npm run dev   # http://localhost:5173

# React örneği (önce react paketi build)
npm run build -w @horasan/webmodules-react
cd examples/react-vite && npm install && npm run dev
```

---

## Teknik kararlar

1. **Public API:** Yalnızca `@horasan/webmodules` paket kökü. `dist/esm/controllers/*` deep import **desteklenmiyor** (3.0).
2. **React:** Core’a React eklenmedi; ayrı paket `@horasan/webmodules-react`, peer `^3.0.0`.
3. **Simülatör güvenlik:** Varsayılan `allow-same-origin` açık. Sıkı mod: `features.strictPreviewIsolation: true` → `simulator-sandbox.helpers.ts`.
4. **E2E host:** `e2e/host/main.ts` + Vite alias `@horasan/webmodules` → `dist/esm/index.js`. `playwright.config.ts` webServer: `npm run e2e:serve`.
5. **Workspaces:** `package.json` → `"workspaces": ["packages/*"]` (yalnızca react paketi; examples ayrı `npm install --prefix`).

---

## E2E notları (flaky önleme)

- Panel toolbar tıklamadan önce zone rail’de panel aktif edilmeli (`e2e/helpers.ts` → `activatePanel`).
- Modal alanları `name` değil `#wm-modal-{field}` id kullanır.
- TopBar Kaydet butonu metin değil `title*="Kaydet"` ile bulunur.
- `page.evaluate` içinde `@horasan/webmodules` import edilemez; `e2e/host/main.ts` üzerinden `window.__wm.persistence` expose edildi.

---

## Bilinen gotcha’lar

| Konu | Detay |
|------|--------|
| Windows `npm` | `C:\WINDOWS\system32\npm` sahte/stub olabilir; `C:\Program Files\nodejs\npm.cmd` kullanın |
| Playwright | İlk e2e öncesi `npx playwright install chromium` veya `npm run test:e2e` (`pretest:e2e` otomatik) |
| `editor.controllers.ts` boyutu | Bilinçli freeze; extract helper’lara devam edilebilir ama zorunlu değil |
| `dist/` | `.gitignore`’da; her build öncesi `npm run build` |
| Demo `server/` | Production için değil; CORS açık |
| Plan dosyaları | `.cursor/plans/*.plan.md` — kullanıcı istemezse **düzenleme** |

---

## Yayın (henüz npm’de olmayabilir)

- `docs/PUBLISH.md` ve `.github/workflows/release.yml`
- GitHub secret: `NPM_TOKEN`
- Manuel: `npm publish --access public --provenance`
- React: `npm publish -w @horasan/webmodules-react`

**3.0.0** merge edildi; npm’e push kullanıcı/CI kararı.

---

## Yapılmadı / opsiyonel sonraki adımlar

- npm’e gerçek `3.0.0` publish + GitHub Release tag
- `strictPreviewIsolation` varsayılan `true` yapmak (major karar; preview özellikleri kısıtlanır)
- `editor.controllers.ts` agresif budama (3.0’da barrel snapshot kasıtlı küçültme yapılmadı, yalnızca deep import dokümante unsupported)
- `examples/*/package-lock.json` — untracked; commit edilip edilmeyeceği netleştirilebilir
- Hosted SaaS / resmi React UI component kütüphanesi — **kapsam dışı**

---

## İlgili dokümanlar

| Dosya | İçerik |
|-------|--------|
| [README.md](README.md) | Giriş, badges, examples, doc index |
| [CHANGELOG.md](CHANGELOG.md) | 3.0.0 release notları |
| [DEPRECATIONS.md](DEPRECATIONS.md) | 2.0 kaldırılanlar + 3.0 unsupported yüzey |
| [docs/migration-3.0.md](docs/migration-3.0.md) | Tüketici geçiş rehberi |
| [docs/threat-model.md](docs/threat-model.md) | Güvenlik + strict vs default sandbox |
| [docs/testing.md](docs/testing.md) | Unit vs e2e |

---

## Git durumu (handoff anı)

```
master @ 6d3e33b (Merge PR #7)
Untracked: examples/react-vite/package-lock.json, examples/vanilla-vite/package-lock.json
```

---

## Yeni asistan için kısa talimat

1. Bu dosyayı ve `CHANGELOG.md` [3.0.0] bölümünü oku.
2. Değişiklik öncesi `npm run prepublish:check` çalıştır.
3. Host sözleşmesini kırma; breaking için semver major + migration doc.
4. `.cursor/plans/` dosyalarını kullanıcı istemedikçe düzenleme.
5. Commit/PR yalnızca kullanıcı istediğinde.
