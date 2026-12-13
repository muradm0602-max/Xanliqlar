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
npm run geo:fetch      açıq geodata → assets/geo/  (bir dəfə; nəticə repoya commit olunur)
                         land.json, lakes.json   Natural Earth 1:10m (public domain; müasir su anbarları çıxarılıb)
                         ohm.json                OpenHistoricalMap: İrəvan və Naxçıvan xanlıqları (CC0)

npm run map:provinces  assets/geo/* + assets/geo/province-seeds.json + data/provinces.json
                         → assets/map/provinces.png   (hər əyalət bir rəngdə; brauzerə getmir)
                         → (build:map) public/map/province-ids.png, data/adjacency.json, data/province-labels.json
```

- Əyalət sərhədləri **ən yaxın nöqtə** üsulu ilə qurulur: hər əyalət bir neçə tarixi yaşayış məntəqəsi ilə təsvir olunur (`province-seeds.json`), hər quru pikseli ən yaxın məntəqənin əyalətinə düşür. OpenHistoricalMap-də sərhədi olan xanlıqların daxilində bu bölgü həmin sərhədi keçmir. Belə qurulmuş sərhədlər təxminidir (`confidence: "low"`) və sonra tarixi xəritələrlə dəqiqləşdiriləcək.
- Xəritə çərçivəsi 37–44.5°N, 42.5–51°E, 1280×1491 px (~0.5 km/px).
- `assets/map/provinces.png`-i rəssamlıq proqramında əl ilə də düzəltmək olar. Yalnız kənarları hamarlanmayan **qələm** aləti istifadə edilməlidir. `npm run build:map` naməlum rəng, kiçik qırıq parça və ya xəritədə olmayan əyalət görsə, heç nə yazmadan dayanır və xətanın yerini göstərir.
- `npm run map:placeholder` M1 test xəritəsini yenidən yaradır. Data fayllarında həqiqi data olsa, işləməkdən imtina edir.

## Qovluq strukturu

```
data/            tarixi data (JSON) və xəritədən yaradılan fayllar
docs/rea/        başqa oyunların və mənbələrin analiz hesabatları
docs/sources.md  mənbələrin siyahısı
assets/          xəritə üçün mənbə data (brauzerə getmir)
public/map/      brauzerin yüklədiyi xəritə faylı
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
