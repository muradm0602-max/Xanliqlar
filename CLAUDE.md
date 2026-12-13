# CLAUDE.md — "Xanlıqlar: 1747–1828" (işçi adı)

Bu fayl Claude Code üçün layihə təlimatıdır. Hər sessiyanın əvvəlində bu faylı oxu və qaydalara əməl et.

---

## 1. Layihənin qısa təsviri

Azərbaycan xanlıqları dövrünü (1747 — Nadir şahın ölümü, 1828 — Türkmənçay müqaviləsi) simulyasiya edən, **brauzerdə oynanan, növbəli (turn-based) tarixi strategiya oyunu**.

- Janr: Grand strategy (Europa Universalis tipli əyalət xəritəsi) + Age of Empires tipli şəhər/qoşun idarəsi (sadələşdirilmiş).
- Oyunçu bir xanlığı seçir. Hər növbə = 1 ay (oyun təxminən 970 növbə).
- Rəqiblər: digər xanlıqlar + böyük güclər (Qacar İranı, Rusiya imperiyası, Osmanlı imperiyası) — hamısı AI.
- Prinsip: **minimum resurs, maksimum dəyər**. Server yoxdur, bütün simulyasiya brauzerdə işləyir, statik hostinq (GitHub Pages).

### Oynanan xanlıqlar (MVP)
Quba, Şəki, Şirvan, Bakı, Qarabağ, Gəncə, Naxçıvan, Talış, İrəvan, Dərbənd.
Sonrakı mərhələ: Cənubi Azərbaycan xanlıqları (Təbriz, Urmiya, Ərdəbil, Xoy, Marağa, Qaradağ və s.).

---

## 2. Texnologiya stack-i

| Sahə | Seçim | Səbəb |
|---|---|---|
| Dil | TypeScript (strict) | Tip təhlükəsizliyi, böyük data modeli |
| Build | Vite | Sürətli, sıfır konfiqurasiya |
| Render | PixiJS v8 (WebGL, Canvas fallback) | 2D xəritə üçün yüngül və sürətli |
| UI | Sadə DOM + CSS (framework yoxdur) və ya Preact | Kiçik bundle |
| State | Saf funksiyalar + immutable `GameState` | Deterministik simulyasiya, save/load asan |
| Data | JSON faylları `/data` qovluğunda | Tarixi faktlar kod deyil, data kimidir |
| Test | Vitest | Simulyasiya qaydalarının testi |
| Saxlama | `localStorage` / IndexedDB (try/catch ilə) | Save oyunları |
| Hostinq | GitHub Pages | Pulsuz |

Əlavə kitabxana əlavə etməzdən əvvəl soruş. Hər yeni asılılıq bundle ölçüsünü artırır.

---

## 3. Qovluq strukturu

```
/
├── CLAUDE.md
├── reference/            # REA üçün klonlanmış xarici repolar (git-ignore, YALNIZ OXUMAQ)
├── docs/
│   ├── rea/              # REA analiz qeydləri (hər istinad üçün ayrıca .md)
│   ├── design/           # Oyun dizayn sənədləri (GDD)
│   └── sources.md        # Tarixi mənbələrin tam siyahısı
├── data/
│   ├── provinces.json    # Əyalətlər (id, ad, rəng kodu, ərazi, gəlir, əhali)
│   ├── khanates.json     # Xanlıqlar (paytaxt, sülalə, başlanğıc vəziyyəti)
│   ├── characters.json   # Xanlar, varislər, tarixi şəxsiyyətlər
│   ├── events.json       # Tarixi hadisələr (tarix, şərt, seçimlər, nəticə)
│   ├── units.json        # Qoşun növləri
│   └── buildings.json    # Binalar (qala, karvansaray, ipək emalatxanası...)
├── public/
│   └── map/
│       ├── provinces.png # Hər əyalət unikal RGB rəngdə (Paradox texnikası)
│       └── terrain.png   # Vizual relyef qatı
└── src/
    ├── core/             # Saf simulyasiya: render və DOM-a TOXUNMUR
    │   ├── state.ts
    │   ├── turn.ts       # Növbə dövrü
    │   ├── economy.ts
    │   ├── military.ts
    │   ├── diplomacy.ts
    │   ├── events.ts
    │   └── rng.ts        # Seed-li təsadüfi ədəd (deterministiklik üçün)
    ├── ai/               # Utility AI (qayda əsaslı qərarlar)
    ├── render/           # PixiJS xəritə, əyalət seçimi, zoom/pan
    ├── ui/               # Panellər, menyular, hadisə pəncərələri
    └── main.ts
```

**Qızıl qayda:** `src/core` heç vaxt `render` və ya `ui`-dən import etmir. Simulyasiya UI-siz də işləməli və test olunmalıdır (OpenFront-un `core` ayrılması kimi).

---

## 4. Data modeli və tarixi dəqiqlik qaydaları

1. **Hər tarixi fakt mənbəli olmalıdır.** Hər JSON obyektində `sources` sahəsi var:
   ```json
   {
     "id": "quba_shamakhi_1767",
     "date": "1767-01",
     "title_az": "Quba və Şəki qoşunları Şamaxını alır",
     "sources": [{ "ref": "Bournoutian 2021", "page": 260 }],
     "confidence": "high"
   }
   ```
2. `confidence`: `high` (bir neçə mənbə uzlaşır), `medium` (bir mənbə), `low` (mübahisəli və ya oyun üçün təxmini). Təxmini rəqəmlər həmişə `low` ilə işarələnir.
3. Mübahisəli məsələlərdə (sərhədlər, status, etnik tərkib) bir mənbəyə əsaslanma. Fərqli tarixşünaslıqları `notes` sahəsində qeyd et.
4. **Faktı uydurma.** Mənbə yoxdursa, `"sources": []` və `"confidence": "low"` yaz və `docs/sources.md`-də TODO aç.
5. Bütün oyunçuya görünən mətnlər `_az` (əsas) və `_en` sahələrində saxlanır (çoxdillilik üçün).

### Əsas mənbələr
- Kameral təsvirlər (1820-ci illər, rus administrasiyası): əhali və vergi rəqəmləri
- АКАК — Qafqaz Arxeoqrafiya Komissiyasının aktları
- G. Bournoutian-ın əsərləri
- AMEA Tarix İnstitutunun nəşrləri, Azərbaycan tarixi (7 cildlik), 3-cü və 4-cü cildlər
- OpenHistoricalMap (sərhədlər, açıq lisenziya)

---

## 5. Oyun mexanikaları (MVP)

- **İqtisadiyyat:** vergi, ipək ticarəti (Şəki, Şirvan), duz və neft (Bakı), karvan yolları. Sikkə zərbi xanlığın müstəqillik göstəricisidir.
- **Hərbi:** qoşunlar əyalətdən əyalətə hərəkət edir, qala mühasirəsi, səhra döyüşü (sadə güc müqayisəsi + relyef + təsadüf).
- **Diplomatiya:** ittifaq, vassallıq, nikah ittifaqı, xərac, böyük gücdən himayə istəmək. Böyük güclərə münasibət (Qacar / Rusiya / Osmanlı) ayrıca göstəricidir.
- **Sülalə:** xanın yaşı, xarakteri və varisləri. Varislik böhranı vətəndaş müharibəsinə səbəb ola bilər.
- **Tarixi hadisələr:** şərtlə aktivləşən hadisə kartları (məsələn Ağa Məhəmməd şahın yürüşləri, Gülüstan müqaviləsi). Oyunçunun seçimi tarixi gedişatı dəyişə bilər.
- **Qələbə şərtləri:** 1828-də müstəqil və ya ən güclü xanlıq olmaq, bütün xanlıqları birləşdirmək, yaxud ssenari məqsədləri.

---

## 6. AI

1. **Oyun rəqibləri: Utility AI** (`src/ai`). Hər qərar (hücum, ittifaq, tikinti) üçün xal hesablanır və ən yüksək xallı seçim edilir. LLM istifadə olunmur: pulsuz, sürətli və deterministikdir.
2. **LLM (opsional, sonrakı mərhələ):** yalnız elçi məktubları, diplomatik dialoq mətnləri və "tarixçi izahı" üçün. API açarı istifadəçidən alınır, kodda saxlanmır. LLM olmadan da oyun tam işləməlidir.

---

## 7. REA (Reverse Engineer Anything) iş axını

REA-nın məqsədi başqa oyunlardan **kod kopyalamaq deyil, həll üsullarını anlayıb öz kodunu yazmaqdır.**

**REA ayrıca agent tərəfindən aparılır:** `.claude/agents/rea-analyst.md`. Hər hansı istinad oyunun necə işlədiyini öyrənmək lazımdırsa, işi özün görmə — `rea-analyst` subagent-inə tapşır. O, L0 (wiki) → L1 (açıq kod) → L2 (data faylları) → L3 (JS/vebsayt, REA MCP) → L4 (binary, REA MCP + Ghidra) pilləkəni ilə ən ucuz səviyyədən başlayır və nəticəni `docs/rea/`-yə yazır. REA (github.com/morluto/rea) quraşdırması: `REA-SETUP.md`.

Əsas agent (sən) yalnız `docs/rea/` hesabatlarını oxuyur və onların "Bizim oyun üçün qərar" bölməsinə əsasən `src/`-də sıfırdan kod yazır.

### İstinadlar
| Repo / Oyun | Nəyi öyrənirik | Lisenziya |
|---|---|---|
| `openfrontio/OpenFrontIO` | Brauzer xəritə render-i, real coğrafi xəritələrin hazırlanması, `core`/`client` ayrılması, deterministik simulyasiya | AGPL v3 + atribusiya: **kod kopyalama qadağandır** |
| `freeciv/freeciv-web` | Növbəli dövr, AI rəqib məntiqi, HTML5 UI | AGPL / GPL: **kopyalama yoxdur** |
| `yairm210/Unciv` | JSON əsaslı qaydalar (ruleset) strukturu | MPL 2.0 |
| `Azgaar/Fantasy-Map-Generator` | Brauzerdə xəritə vizuallaşdırması, sərhəd çəkmə | MIT |
| Europa Universalis IV (wiki) | Əyalət sistemi, diplomatiya, hadisə dizaynı | Proprietar: **yalnız dizayn ideyası**, asset və mətn yoxdur |

### Addımlar (hər istinad üçün)
1. `reference/` qovluğuna `git clone --depth 1` et. Bu qovluq `.gitignore`-dadır.
2. Repo strukturunu kəşf et: giriş nöqtəsi, əsas modullar, data axını.
3. Konkret bir sualı araşdır, məsələn: *"OpenFront əyalət sərhədlərini necə render edir?"*
4. Nəticəni `docs/rea/<repo>-<mövzu>.md` faylına yaz. Faylda bunlar olsun:
   - Problem
   - Onların həlli (öz sözlərinlə, kod parçası **yox**, ən çox 5–10 sətirlik psevdokod)
   - Güclü və zəif tərəflər
   - **Bizim layihəyə uyğunlaşdırma qərarı**
5. Yalnız bundan sonra `src/` altında **sıfırdan** öz implementasiyanı yaz.
6. `reference/` qovluğundan `src/`-ə heç vaxt fayl köçürmə və ya böyük kod bloku yapışdırma.

---

## 8. Kod yazma qaydaları

- TypeScript `strict: true`. `any` qadağandır.
- `src/core` funksiyaları saf olmalıdır: `(state, action) => newState`. Təsadüflik yalnız `rng.ts` vasitəsilə (seed ilə).
- Hər yeni mexanika üçün ən azı bir Vitest testi yaz.
- Fayl başına 300 sətirdən çox olmasın. Çox olsa, böl.
- Kod və dəyişən adları ingiliscə, oyunçuya görünən mətnlər `data/` və i18n vasitəsilə azərbaycanca.
- Hər mərhələdən sonra `npm run build` və `npm test` işlət, xətasız olduğunu yoxla.
- Performans hədəfi: orta laptopda 60 FPS, ilk yükləmə 2 MB-dan az.
- Böyük dəyişiklikdən əvvəl qısa plan təqdim et və təsdiq gözlə.

---

## 9. Mərhələlər (roadmap)

- [x] **M0 — REA:** OpenFront və Unciv analizi, `docs/rea/` qeydləri
- [x] **M1 — Xəritə:** `provinces.png` + PixiJS render, zoom/pan, əyalət üzərinə klik, məlumat paneli _(test xəritəsi ilə; həqiqi xəritə M2-də)_
- [ ] **M2 — Data:** 10 xanlıq, ~40 əyalət, başlanğıc 1747 vəziyyəti (mənbəli)
- [ ] **M3 — Növbə dövrü:** iqtisadiyyat, gəlir/xərc, tarix sayğacı
- [ ] **M4 — Hərbi:** qoşun hərəkəti, döyüş, mühasirə
- [ ] **M5 — Diplomatiya + Utility AI**
- [ ] **M6 — Tarixi hadisələr:** 30+ mənbəli hadisə
- [ ] **M7 — UI cilalanması, save/load, onboarding (tutorial)**
- [ ] **M8 — Deploy (GitHub Pages)**, sonra LLM dialoqları (opsional)

---

## 10. Əmrlər

```bash
npm install          # asılılıqlar
npm run dev          # lokal server (http://localhost:5173)
npm run build        # production build
npm test             # Vitest
```
