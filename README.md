# Xanlıqlar: 1747–1828

Azərbaycan xanlıqları dövrünü simulyasiya edən, **brauzerdə oynanan növbəli tarixi strategiya oyunu** (işçi adı).

Dövr Nadir şahın ölümündən (1747) Türkmənçay müqaviləsinə (1828) qədərdir. Oyunçu bir xanlığı idarə edir. Hər növbə bir aydır, bütün oyun təxminən 970 növbədir. Rəqiblər digər xanlıqlar və böyük güclərdir: Qacar İranı, Rusiya imperiyası, Osmanlı imperiyası. Rəqiblərin hamısını AI idarə edir.

> *A browser-based, turn-based historical strategy game about the Azerbaijani khanates, 1747–1828. Province map in the style of grand strategy games, simplified city and army management. Runs fully in the browser with no server.*

## Vəziyyət

Layihə erkən inkişaf mərhələsindədir.

| Mərhələ | Vəziyyət |
|---|---|
| M0: Başqa oyunların həll üsullarının analizi (OpenFront, Unciv) | ✅ |
| M1: Xəritə: render, zoom/pan, əyalətə klik, məlumat paneli | ✅ hələlik test xəritəsi ilə |
| M2: Data: 10 xanlıq, ~40 əyalət, 1747 vəziyyəti (mənbəli) | ⏳ davam edir |
| M3: Növbə dövrü, iqtisadiyyat | — |
| M4: Hərbi: qoşun hərəkəti, döyüş, mühasirə | — |
| M5: Diplomatiya və rəqib AI | — |
| M6: Tarixi hadisələr | — |
| M7: UI, yadda saxlama/yükləmə, tutorial | — |
| M8: Deploy (GitHub Pages) | — |

Hazırkı xəritədəki `test_*` əyalətləri və xanlıqları **uydurmadır, tarixi deyil**. Onlar yalnız xəritə sistemini yoxlamaq üçündür. M2-də mənbəli data ilə əvəz olunacaq.

## İşə salmaq

Node.js 24+ lazımdır. Build skriptləri TypeScript-i Node-da birbaşa işlədir.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest
npm run build        # tip yoxlaması və production build (dist/)
```

İdarəetmə: siçan çarxı ilə zoom, sürükləməklə xəritəni hərəkət etdirmək, əyalətə kliklə məlumat panelini açmaq.

## Texnologiyalar

TypeScript (strict), Vite, PixiJS v8, Vitest. UI framework yoxdur. Server yoxdur, hər şey brauzerdə işləyir və sayt statik hostinqdə yerləşə bilir.

## Xəritə necə qurulur

Xəritə build vaxtı bir dəfə hazırlanır, brauzer yalnız hazır nəticəni yükləyir:

```
public/map/provinces.png ──┐                    ┌─► public/map/province-ids.png  (hər pikseldə əyalətin nömrəsi)
                           ├─ npm run build:map ─┼─► data/adjacency.json          (qonşu əyalətlər)
data/provinces.json ───────┘                    └─► data/province-labels.json    (ad yerləri, sərhəd qutuları)
```

- `provinces.png`-də hər əyalət unikal bir rəngdədir, dəniz və xəritədən kənar sahə şəffafdır.
- Şəkildə naməlum rəng (məsələn, hamarlanmış kənarlar), kiçik qırıq parça və ya xəritədə olmayan əyalət olsa, skript heç nə yazmadan dayanır və xətanın yerini göstərir.
- `npm run map:placeholder` test xəritəsini yenidən yaradır. Data fayllarında həqiqi data olsa, işləməkdən imtina edir.

## Qovluq strukturu

```
data/            tarixi data (JSON) və xəritədən yaradılan fayllar
docs/rea/        başqa oyunların və mənbələrin analiz hesabatları
docs/sources.md  mənbələrin siyahısı
public/map/      xəritə şəkilləri
scripts/         build vaxtı işləyən skriptlər (xəritə pipeline-ı)
src/core/        oyun simulyasiyası (render və UI-dan asılı deyil, ayrıca test olunur)
src/render/      PixiJS xəritə
src/ui/          panellər, mətnlər (az/en)
```

## Tarixi dəqiqlik

Hər tarixi fakt mənbəli olmalıdır. `data/` fayllarındakı hər qeyddə bu sahələr var:

- `sources`: istinadlar. Hər istinad `data/sources.json`-dakı bir mənbəyə uyğun olmalıdır.
- `confidence`: `high`, `medium` və ya `low`.
- `notes`: mübahisəli məsələlərdə fərqli tarixşünaslıq baxışları burada yazılır.

Mənbəsiz qeyd yalnız `confidence: "low"` ola bilər. Bu qaydalar oyun açılanda və `npm test` zamanı avtomatik yoxlanır. Ətraflı qaydalar: [`CLAUDE.md`](CLAUDE.md) §4 və [`docs/sources.md`](docs/sources.md).

Başqa oyunlardan kod kopyalanmır. Onların həll üsulları analiz olunur (`docs/rea/`) və kod sıfırdan yazılır.

## Lisenziya

Hələ seçilməyib.
