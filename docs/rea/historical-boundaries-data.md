# Tarixi sərhəd dataları — 1747–1828 Cənubi Qafqaz xəritəsi üçün mənbə araşdırması
Səviyyə: L0 (sənəd, wiki, açıq API-lər) · Tarix: 2026-12-13

> Bu, oyun REA-sı deyil, **data mənbəyi araşdırmasıdır**. Binary və REA MCP istifadə olunmayıb.
> Real sorğuların cavabları `reference/ohm/`, `reference/natural-earth/`, `reference/historical-basemaps/` qovluqlarındadır (git-ignore).
> Bu hesabat hüquqi məsləhət deyil; lisenziya şərhləri layihə sahibinin qərarı üçün xülasədir.

## Problem

M2 üçün həqiqi `public/map/provinces.png` lazımdır: təxminən 40 əyalət, 10 xanlıq (Quba, Şəki, Şirvan, Bakı, Qarabağ, Gəncə, Naxçıvan, Talış, İrəvan, Dərbənd) və Qacar/İran, Rusiya, Osmanlı, Kartli-Kaxeti sərhəd zonaları. Hər piksel bir əyalətin dəqiq RGB rəngində olmalıdır, xəritədən kənar şəffaf olmalıdır. `scripts/build-map.ts` naməlum rəngi (məsələn antialiasing pikselini) **xəta** sayır, 64 px-dən kiçik qopuq parçanı xəta, 400 px-dən kiçik əyaləti xəbərdarlıq sayır, ən çox 255 əyalət qəbul edir (`scripts/map/indexing.ts`, `MAX_PROVINCES`).

İstifadəçi variant C-ni seçib: xəritə açıq lisenziyalı sərhəd datasından skriptlə avtomatik çəkilir, sonra lazım olsa əl ilə düzəldilir. Suallar: belə data varmı, lisenziyası nədir, onu PNG-yə necə çevirmək olar və xanlıqdan aşağı bölgüləri (mahalları) haradan almaq olar.

## Araşdırılan mənbələr

| Mənbə | Əhatə (bizim bölgə) | Dövr | Lisenziya | Format | Keyfiyyət | Real yoxlanıb? |
|---|---|---|---|---|---|---|
| **OpenHistoricalMap (OHM)** | Xanlıqlardan **yalnız İrəvan və Naxçıvan**. Böyük güclər var: Əfşar, Qacar/İran, Rusiya, Osmanlı, Kartli-Kaxeti | Xanlıqlar: 1736/1747–1828. Dövlətlər: hissə-hissə | CC0 (bəzi obyektlərdə `license=*` teqi ola bilər, bizim obyektlərdə yoxdur) | OSM data modeli: Overpass JSON, planet PBF, vektor tile | Orta və zəif: qaba həndəsə, mənbəsi Wikipedia şəkilləri, `fixme` teqləri var | **Bəli**, Overpass ilə (aşağıya bax) |
| **Tomkeev xəritəsi, 1901** ("Карта Кавказского края с обозначением границ 1801-1813 г.", Qafqaz Hərbi Dairəsi qərargahı, Tiflis) | Bütün Qafqaz: xanlıqlar, sultanlıqlar, Kartli-Kaxeti | 1801–1813 | Public domain (Commons-da belə işarələnib, müəllif 1913-də ölüb) | Raster JPG, 4936×4049, georeferens edilməyib | İlkin mənbəyə yaxın, 1901 rus hərbi tarixşünaslığı | **Bəli**, Commons API metadata |
| Wikimedia Commons, müasir xəritələr (HistoryofIran, AoifeIves, Golden, Abu Zarr və b.) | Ayrı-ayrı xanlıqlar, bəzilərində mahallar | ~1795–1828 | CC BY-SA 3.0 / 4.0 | PNG, SVG | Fərqli. Çoxu tək müəllifin "own work"-üdür, bəziləri Bournoutian-a, bəziləri AMEA nəşrlərinə əsaslanır | **Bəli**, lisenziya metadata. Məzmun yoxlanmayıb |
| Natural Earth | Sahil xətti, quru poliqonu, göllər (Sevan, Urmiya) | Müasir | Public domain, atribusiya tələb olunmur | GeoJSON, Shapefile | Yaxşı. 50m miqyasında Xəzər `land` qatında su kimi (deşik) çıxır | **Bəli**, `ne_50m_land`, `ne_50m_lakes` |
| aourednik/historical-basemaps | Dövlətlər səviyyəsi. 1783, 1800, 1815: "Persia", "Russian Empire", "Ottoman Empire". **Xanlıq yoxdur**, Gürcüstan ayrıca yoxdur | 1783/1800/1815 snapshot | GPL-3.0 | GeoJSON | Dünya miqyası, `BORDERPRECISION` 1–3 | **Bəli**, `index.json` |
| geoBoundaries (müasir rayonlar) | AZE ADM2 (79 vahid), ARM ADM1, GEO ADM2, IRN/RUS/TUR ADM2 | Müasir (2005–2021) | AZE: CC BY-SA 3.0 (mənbə Wikipedia). GEO: public domain. ARM: CC BY 2.5. IRN/RUS/TUR: ODbL (OSM) | GeoJSON | Mahal təxmini üçün kömək edir, tarixi deyil | **Bəli**, API metadata |
| OpenStreetMap (müasir rayon və kəndlər) | Bütün bölgə | Müasir | ODbL 1.0 | Overpass, PBF | Yaxşı | Yoxlanmayıb (lisenziya məlum: ODbL) |
| Wikidata (kənd koordinatları) | Kameral siyahılardakı kəndlərin bir hissəsi | Müasir koordinat | CC0 | SPARQL, JSON | Əhatə yoxlanmayıb | Yoxlanmayıb |
| GADM, GeaCron, Euratlas | — | — | Proprietar və ya qeyri-kommersiya | — | — | **İstifadə üçün təklif olunmur**, yalnız istinad |
| NYU Geo / Harvard: Reinecke 1802 Qafqaz xəritəsi (georeferens edilmiş raster) | Qafqaz | 1802 | Yoxlanmayıb | GeoTIFF (ehtimal) | Yoxlanmayıb | Yoxlanmayıb, yalnız axtarış nəticəsi: https://geo.nyu.edu/catalog/harvard-g7120-1802-r4/metadata |

### OHM — real Overpass yoxlaması (2026-12-13)

Endpoint: `https://overpass-api.openhistoricalmap.org/api/interpreter` (işləyir, cavabın başlığında "The data ... is made available under CC0" yazılır). Hesab və açar tələb olunmur.

1. **Sorğu 1:** bbox 38–44°N, 43–50.5°E daxilində `boundary` teqli bütün relation-lar (`reference/ohm/q1.txt` → `boundaries_bbox.json`, 1 MB). Nəticə: 294 relation, onlardan **32-si** 1747–1828 aralığına düşür. Hamısı `boundary=administrative`, hamısında `start_date` var.
2. **Sorğu 2:** bütün OHM-də adı "Khanate" olan relation-lar (`q2.txt` → `khanate_names_global.json`). Cənubi Qafqazdan **yalnız iki** nəticə var. Qalanları Krım, Həştərxan, Qazax, Xivə, Buxara, Kokand, Kalat, Cunqar və s.-dir.
3. **Sorğu 3:** seçilmiş relation-ların həndəsəsi (`q3.txt`). Yalnız iki xanlıq saxlanılıb: `khanates_erivan_nakhichevan_geom.json`, 105 KB. İmperiya poliqonları 27 MB olduğu üçün silindi.

**Tapılan xanlıqlar:**

| Relation | Ad | admin_level | start_date | end_date | Həndəsə | Mənbə teqi |
|---|---|---|---|---|---|---|
| r2958070 | Erivan Khanate (`خانات ایروان`), wikidata Q210198 | 4 | 1736 | 1828-02-28 | 25 way, 1911 nöqtə, yalnız `outer`, qapalı | `source:geometry` = Wikipedia, `File:Map_of_the_Erivan_Khanate_in_1820.svg` (CC BY-SA 4.0) |
| r2958068 | Nakhichevan Khanate (`خانات نخجوان`), wikidata Q1634940 | 4 | 1747 | 1828-02-28 | 21 way, 937 nöqtə, yalnız `outer`, qapalı | `source:geometry` = Wikipedia, `File:ErevanKhanate.gif` (armenica.org, CC BY-SA 3.0) |

İki xanlıq **4 ortaq way** paylaşır, yəni ortaq sərhəd topoloji cəhətdən düzgündür: boşluq və üst-üstə düşmə yoxdur. `end_event` = "Merged into Armenian Oblast".

**Bölgədəki böyük güclər (1747–1828 ilə kəsişən):**
- Əfşar dövləti r2923086 (1740–1796).
- Qacar İranı r2694887 (1789–1813-10-24), r2694888 (1813-10-24 → 1828-02-22), r2694889 (1828-02-22 → 1935). Hamısında `source:geometry` Gülüstan müqaviləsi xəritəsidir (Wikipedia).
- Rusiya imperiyası: 15 relation, 1743-08-18-dən 1829-ə qədər. 1815–1828 versiyası r2746527-dir. Hamısında `fixme:s="needs source for boundary lines"`, birində `fixme="still many intermediate changes missing"` var.
- Osmanlı: 7 relation (r2746687 1718–1774, ..., r2851368 1821–1829).
- Kartli-Kaxeti r2851961 (1762 → 1801-09-12), `fixme:s="needs source for boundary lines"`.
- Çərkəziya r2965979.

**OHM keyfiyyət qiymətləndirməsi:**
- Qalan 8 xanlıq **yoxdur**: Quba, Şəki, Şirvan, Bakı, Qarabağ, Gəncə, Talış, Dərbənd. Dağıstan hakimiyyətləri (Tarku şamxallığı, Qaytaq, Avar), İlisu sultanlığı və Cənubi Azərbaycan xanlıqları da yoxdur. 1747-ci il üçün ayrıca Kartli və Kaxeti çarlıqları yoxdur. Onlar 1762-də birləşib, OHM yalnız birləşmiş halı verir.
- Mövcud iki xanlıq **anaxronizm** daşıyır: İrəvanın həndəsəsi 1820-ci il xəritəsindəndir, amma 1736–1828 bütün dövrə şamil edilir.
- Tarixlər ziddiyyətlidir: xanlıqların `end_date`-i 1828-02-28-dir, İran relation-ının `end_date`-i isə 1828-02-22-dir. Hansının doğru olduğu yoxlanmayıb.
- Əfşar (→1796) və Qacar (1789→) relation-ları 1789–1796 aralığında üst-üstə düşür.
- İrəvan və Naxçıvan poliqonları CC BY-SA şəkillərdən izlənib (tracing), sonra CC0 kimi yüklənib. Bu, OHM-in öz provenance problemidir. Biz CC0 şərtlərinə əsaslana bilərik, amma bunu `notes`-da qeyd etmək düzgündür.
- Həndəsə oyun miqyası üçün kifayət qədər detallıdır: 1911 nöqtə, təxminən 0.5 km/px-də hamar sərhəd.

**OHM lisenziyası və atribusiya:**
- Data CC0-dır, atribusiya tələb olunmur, amma xahiş olunur. Təklif olunan mətn: "Map data courtesy of the OpenHistoricalMap project, in the public domain unless otherwise noted." Mənbə: https://www.openhistoricalmap.org/copyright
- Vektor tile-larda `osm_land` qatı və sahil xətti **ODbL**-dir. Overpass ilə aldığımız relation-lar bura aid deyil. Mənbə: https://wiki.openstreetmap.org/wiki/OpenHistoricalMap/Reuse

**OHM-dən data almaq yolları** (https://wiki.openstreetmap.org/wiki/OpenHistoricalMap/Reuse):
- Overpass: real yoxlanıb, kiçik regional sorğular üçün ən uyğun yoldur.
- Planet dump (`https://planet.openhistoricalmap.org/`): gündəlik çıxır, bizə lazım deyil.
- Vektor tile (`https://vtiles.openhistoricalmap.org/maps/ohm_admin.json`, tarix `start_decdate`/`end_decdate` ilə süzülür): yoxlanmayıb.
- QLever SPARQL və REST API `/api/0.6/`: yoxlanmayıb.

### Wikimedia Commons — yoxlanmış fayllar (Commons API `extmetadata`)

| Fayl | Lisenziya | Müəllif / əsas | Qeyd |
|---|---|---|---|
| `File:Map of Caucasus with the borders 1801-1813.JPG` (= `Map of Caucasus 1801.jpg`) | **Public domain** | Tomkeev, Tiflis 1901 | Ən dəyərli açıq mənbə. Georeferens tələb edir |
| `File:The South Caucasus in the last quarter of the 18th century.svg` | CC BY-SA 4.0 | HistoryofIran, Bournoutian 2021-ə əsasən | Yalnız istinad üçün |
| `File:Political map of the eastern part of the Southern Caucasus between 1795–1801.svg` | CC BY-SA 4.0 | HistoryofIran, Bournoutian-a əsasən | Yalnız istinad üçün |
| `File:Map of the Erivan Khanate in 1820.svg` | CC BY-SA 4.0 | HistoryofIran, Bournoutian 1992 s. 25 | OHM r2958070-in mənbəyi |
| `File:ErevanKhanate.gif` | CC BY-SA 3.0 | armenica.org | OHM r2958068-in mənbəyi |
| `File:Khanates of the Caucasus.png` | CC BY-SA 4.0 | Golden, "own work" | Mənbə göstərilməyib |
| `File:Azerbaijani khanates in the 18th-19th centuries.png` | CC BY-SA 3.0 | Abu Zarr, Tapper (Shahsevan) və b. | — |
| `File:Administrative Map of the Quba Khanate in 1796.png` | CC BY-SA 4.0 | AoifeIves. Mustafazadə 2005, İbişov 2012 | 12 mahal göstərilir |
| `File:Administrative Map of the Karabakh Khanate in 1822.png` | CC BY-SA 4.0 | AoifeIves | 24 mahal |
| `File:Administrative Map of the Nakhichevan Khanate in 1828.png` | CC BY-SA 4.0 | AoifeIves. Grigoryev 1833, OSM | 9 mahal |
| `File:Ethnic Map of the Shirvan Khanate in 1820.png` | CC BY-SA 4.0 | AoifeIves. Bournoutian 2016 (1820 sorğusu) | 17 mahal |
| `File:Ethnic Map of the Shaki Khanate in 1819.png` | CC BY-SA 4.0 | AoifeIves | 8 mahal |
| `File:Map of the Baku Khanate in 1796.png` | CC BY-SA 4.0 | AoifeIves. OSM data | — |

Vacib məqam: CC BY-SA xəritəsindən poliqon izləmək **törəmə əsər** yaradır. Bu halda `provinces.png` və GeoJSON-umuz BY-SA ilə yayılmalı olar. Buna görə bu xəritələri **mənbə kimi oxumaq və çarpaz yoxlamaq** olar, **izləmək üçün təklif etmirəm**. Public domain Tomkeev xəritəsində belə məhdudiyyət yoxdur.

## Texniki variantlar: GeoJSON → `provinces.png`

### Proyeksiya
Bölgə kiçikdir: təxminən 38–44.5°N, 43–50.5°E.
- **Ekvidistant silindrik (equirectangular), standart paralel 41°:** `x = (lon − 43) · cos 41° · k`, `y = (44.5 − lat) · k`. Miqyas xətası kənarlarda ±5%-dir (cos 38° = 0.788, cos 44° = 0.719). Formul 2 sətirdir, tərsi də trivialdır.
- **Lambert konformal konik** (standart paralellər 39° və 43°): forma daha dəqiq çıxır, formul ~15 sətirdir. `proj4` (MIT, 824 KB unpacked) lazım deyil.
- Tövsiyə: oyun miqyasında fərq gözlə görünməz, ona görə ekvidistant silindrik kifayətdir.

### Ölçü və 2 MB büdcəsi
- Eni 7.5° × cos 41° ≈ 630 km, hündürlüyü 6.5° ≈ 720 km. **1280×1460 px** olarsa, ~0.5 km/px alınır.
- Ən kiçik xanlıq Bakıdır. Onun bir əyaləti belə minlərlə piksel olar, `MIN_PROVINCE_PIXELS = 400` rahat keçir.
- Düz rəngli PNG çox yaxşı sıxılır. Mövcud test xəritəsi 13 KB-dır. 40–60 rəngli 1.9 Mpx xəritənin **təxminən 50–200 KB** olacağını gözləyirəm. Bu **təxmindir, ölçülməyib**.
- Brauzerə yalnız `province-ids.png` (8-bit) gedir. `provinces.png` də `public/`-dədir. Onu build-a daxil etməmək ayrıca qərardır (açıq sual 6).

### Rasterləşdirmə — müqayisə

| Variant | Asılılıq | Antialiasing | Qeyd |
|---|---|---|---|
| **A. Öz scanline poliqon doldurmamız** (TS, `scripts/map/`) | Yoxdur (`pngjs` artıq var) | Tam yoxdur: hər pikselin mərkəzi poliqonun içindədirsə, rənglənir | ~80–120 sətir: even-odd scanline, multipolygon və deşiklər, `[x0, x1)` yarım-açıq qayda. Ortaq kənarlı iki poliqon arasında boşluq və üst-üstə düşmə yaranmır. Test etmək asandır, deterministikdir |
| B. `d3-geo` + `canvas` / `@napi-rs/canvas` | d3-geo 255 KB (ISC). canvas 404 KB + native Cairo binary, @napi-rs/canvas 187 KB + native Skia binary. Native binary-lərin ölçüsü yoxlanmayıb, ehtimalən bir neçə MB | Canvas default olaraq antialias edir. Söndürmə node-canvas-da `ctx.antialias='none'` ilə ola bilər, **yoxlanmayıb** | Native build Windows-da problem yarada bilər |
| C. GDAL `gdal_rasterize` | Xarici binary (MIT/X), npm deyil | Yoxdur (burn) | Layihəyə GDAL quraşdırmaq lazım olar. CLAUDE.md minimalizmi ilə uyğun gəlmir |
| D. `mapshaper` | 19.4 MB, MPL-2.0 | SVG ixrac edir, raster yox | Sadələşdirmə üçün yaxşıdır, rasterləşdirməyə uyğun deyil |

Köməkçi paketlər, istəyə görə (hamısı build-time devDependency olar, bundle-a təsir etmir):
- `osmtogeojson` (MIT, 419 KB): Overpass way-lərini poliqona yığır. Əvəzinə öz "way stitching" funksiyamızı da yaza bilərik: uc nöqtələri birləşdirmək, ~40 sətir.
- `polygon-clipping` (MIT, 350 KB): poliqonları quru maskası ilə kəsir. Raster yanaşmada lazım deyil: maskanı piksel səviyyəsində tətbiq etmək olar.

**Asılılıqsız variant mümkündür** və mənim fikrimcə ən uyğunudur, çünki bütün əməliyyatlar raster səviyyəsində sadədir:
```
for each poligon (prioritet sırası ilə: fon → böyük güc → xanlıq → mahal bölgüsü):
    proyeksiya et → piksel koordinatları
    scanline: hər sətir y+0.5 üçün kənarlarla kəsişmələri tap, sırala, cüt-cüt [x0,x1) doldur
quru maskası (Natural Earth land, eyni scanline ilə) → maskadan kənar piksel = şəffaf
boş qalan quru pikselləri → ən yaxın rənglənmiş qonşunun rəngi (BFS) və ya xəta
<64 px qopuq parçalar → ən böyük qonşuya birləşdir; sonra build-map.ts işə düşür
```

### Xəzər və sahil xətti
- Natural Earth `ne_50m_land`-da Xəzər su kimi çıxır. Real yoxlanıb: (51°E, 42°N) və (51°E, 38°N) su, Bakı və Şamaxı quru nöqtələridir. Sevan və Urmiya `ne_50m_lakes`-dədir. Xəzər `lakes` qatında **yoxdur**. 10m versiyası daha dəqiqdir (lakes 5 MB), onu yükləmədim.
- XVIII əsrdə Xəzərin səviyyəsi və Kür deltası, Abşeron, Sarı adası kimi sahillər müasirdən fərqli ola bilər. Bu **yoxlanmayıb**, ~0.5 km/px miqyasında böyük ehtimalla əhəmiyyətsizdir. Əgər əhəmiyyətlidirsə, əl ilə düzəliş edilər.
- Natural Earth public domain-dir, atribusiya lazım deyil (https://www.naturalearthdata.com/about/terms-of-use/).

### Əl ilə düzəliş qaydası
Rəssamlıq proqramında yalnız **qələm (pencil) aləti** istifadə edilməlidir: antialiasing söndürülmüş, yumşaq fırça olmadan. Əks halda `build-map` naməlum rəng xətası verəcək. Bu, artıq mövcud qorunmadır.

## Mahal problemi

**Açıq vektor mahal datası tapılmadı.** OHM-də bölgə üçün 1828-dən əvvəlki `admin_level` 5–8 obyekti yoxdur. Real yoxlanıb: 1747–1828-ə düşən relation-lar yalnız `admin_level` 2 və 4-dür. OHM-də müasir Azərbaycan rayonları da yoxdur.

Əsas müşahidə: **mahal oyun əyaləti üçün çox xırdadır.** Şirvanda 17, Qarabağda 24, Qubada 12, Şəkidə 8, Naxçıvanda 9 mahal olub. Rəqəmlər Commons fayllarının təsvirindən götürülüb və yoxlanmayıb. ~40 əyalət hədəfi üçün hər xanlıq 2–5 əyalətə bölünməlidir. Deməli, bir oyun əyaləti = **bir neçə mahalın qrupu** olacaq.

### Mahalları necə qurmaq olar (variantlar)
1. **Kənd → mahal → Voronoi (tövsiyə edirəm).**
   - Kameral təsvirlərdə və rus sorğularında hər mahalın kənd siyahısı var. Məsələn, Bournoutian 2016, *The 1820 Russian Survey of the Khanate of Shirvan*. Qarabağ 1823 təsviri, Grigoryev 1833 Naxçıvan təsviri (https://www.prlib.ru/item/453968, Commons faylının istinadından).
   - Kəndləri Wikidata (CC0) koordinatları ilə geokodla. Hər xanlıq poliqonunun daxilində hər pikseli ən yaxın kəndin mahalına təyin et (raster "nearest seed", asılılıqsız).
   - Lisenziya cəhətdən təmizdir. Mahal adları mənbəlidir, sərhədin özü təxminidir.
2. **Müasir rayonların birləşməsi.**
   - Hər əyalət = müasir rayonlar qrupu. Məsələn, Quba əyaləti ≈ bir neçə müasir rayon. Bu uyğunluq özü mənbə tələb edir.
   - Data: geoBoundaries AZE ADM2 (**CC BY-SA 3.0**, mənbə Wikipedia) və ya OSM (**ODbL**). İkisi də share-alike-dır. Repoda saxlanılan GeoJSON və ehtimalən `provinces.png` də bu şərtlərə düşər. Ən azı "© OpenStreetMap contributors" atribusiyası tələb olunur.
   - Gürcüstan ADM2 public domain-dir, Ermənistan ADM1 CC BY 2.5-dir.
   - Müasir sərhədlər tarixi mahallarla uyğun gəlmir.
3. **Tomkeev xəritəsindən (PD) əl ilə rəqəmsallaşdırma.** Xanlıq sərhədləri üçün ən yaxşı açıq mənbədir. Mahalları göstərib-göstərmədiyi **yoxlanmayıb**. Georeferens tələb edir (QGIS Georeferencer, pulsuz).

Bütün belə əyalətlər `confidence: "low"` olmalıdır. `notes` sahəsində bu yazılmalıdır: "Sərhəd kəndlərin ən yaxın-qonşu bölgüsü ilə təxmini qurulub; mahal adları [mənbə, səhifə] üzrədir; xətt tarixi deyil".

### Vacib dizayn qeydi: həndəsə və sahiblik ayrıdır
Mövcud açıq mənbələrin hamısı **~1795–1828** vəziyyətini göstərir: Tomkeev 1801–1813, Bournoutian 1820, kameral təsvirlər 1820-lər. 1747-ci il üçün dəqiq sərhəd xəritəsi tapılmadı. Məsələn, Qarabağ xanlığı 1748-də yaranıb (Commons təsviri), Dərbəndin Qubaya keçməsi sonradır.

Həll: `provinces.png` **sabit, mahal əsaslı əyalət həndəsəsi** olsun. 1747-ci ildə hansı əyalətin hansı xanlığa aid olduğu isə `provinces.json` / `khanates.json`-da **data** kimi saxlanılsın (mənbə və `confidence` ilə). Bu, Paradox modelinə uyğundur və 1828-ə qədər sərhəd dəyişikliklərini də yeni xəritə çəkmədən idarə edir. Əyalət sərhədləri mahal qruplarının xətti üzrə çəkilsə, sonrakı köçmələr də bütöv əyalət kimi ifadə oluna bilər.

### Mübahisəli sərhədlər
CLAUDE.md 4.3 tək mənbəyə əsaslanmağı qadağan edir. Mövcud açıq xəritələr fərqli tarixşünaslıqlardan gəlir:
- İran mərkəzli: HistoryofIran, Bournoutian-a əsaslanır.
- Erməni: armenica.org, OHM Naxçıvanın mənbəyi.
- Azərbaycan: AoifeIves (Mustafazadə, İbişov), Abu Zarr.
- Rus hərbi: Tomkeev 1901.

Hər xanlıq sərhədi üçün ən azı iki mənbə müqayisə edilməlidir: Tomkeev (PD) + Bournoutian + AMEA "Azərbaycan tarixi" III–IV cild xəritələri. Fərqlər `notes`-a yazılmalıdır.

## Bizim layihə üçün tövsiyə olunan qərar

- **Götürürük:**
  - OHM r2958070 (İrəvan) və r2958068 (Naxçıvan) poliqonları, CC0. `confidence: "medium"`, `notes`-da mənbə zənciri: OHM → Wikipedia şəkli → Bournoutian 1992 / armenica.org.
  - OHM-dən böyük güclərin 1747-yə yaxın relation-ları kənar fon zonaları üçün: Əfşar r2923086, Osmanlı r2746687, Rusiya r2851879. Kartli-Kaxeti r2851961 1762-dən başlayır, 1747 üçün ayrıca qərar lazımdır.
  - Natural Earth (PD) quru maskası və göllər üçün.
  - Tomkeev 1901 (PD) qalan 8 xanlığın sərhədləri üçün əsas açıq mənbə kimi.
- **Dəyişirik:**
  - Avtomatik pipeline belə olacaq: `GeoJSON (OHM + əl ilə rəqəmsallaşdırılmış) → ekvidistant proyeksiya → öz scanline doldurmamız → NE quru maskası → boşluq doldurma → provinces.png → build-map.ts`.
  - Yeni asılılıq **yoxdur**. Yalnız `pngjs` istifadə olunur.
  - Mahal əsaslı əyalətlər "kənd → ən yaxın qonşu" üsulu ilə, Wikidata CC0 koordinatları ilə qurulur. Bunlar `confidence: "low"` olur.
- **Götürmürük:**
  - CC BY-SA Commons xəritələrindən izləmə (share-alike). Onlar yalnız çarpaz yoxlama üçündür.
  - GADM, GeaCron, Euratlas (lisenziya).
  - historical-basemaps (GPL-3.0, xanlıq yoxdur).
  - GDAL, node-canvas (ağır və native).

Atribusiya, tövsiyə olunan və CC0 üçün könüllü: oyunun "Haqqında" səhifəsində "Map data: OpenHistoricalMap (public domain); Natural Earth; Tomkeev 1901 (public domain)". OSM və geoBoundaries istifadə olunarsa, onların tələbləri **məcburidir**.

## Qəbul edilmiş qərarlar (2026-12-13, layihə sahibi)

1. **Qalan 8 xanlığın sərhədi: iki mərhələdə.** Əvvəlcə (c) variantı tətbiq olunur: kənd → ən yaxın qonşu bölgüsü, Wikidata CC0 koordinatları ilə. Nəticə avtomatikdir və `confidence: "low"` alır. Sonra sərhədlər Tomkeev 1901 (PD), Bournoutian və AMEA "Azərbaycan tarixi" III–IV cild ilə müqayisə edilib əl ilə dəqiqləşdirilir.
2. **Həndəsə üçün yalnız CC0 və public domain mənbələr.** ODbL və CC BY-SA mənbələr (OSM, geoBoundaries AZE, Commons xəritələri) yalnız çarpaz yoxlama üçün istifadə olunur, onlardan sərhəd izlənmir.
3. **Datanı OHM-ə geri vermək:** indi yox. M2-dən sonra yenidən baxılacaq, bunun üçün layihə sahibinin hesabı lazımdır.
4. **Gürcüstan 1747-də:** Kartli və Kaxeti ayrıca zonalar kimi göstərilir. Kartli-Kaxeti 1762-də birləşib.
5. **Dağıstan və İlisu:** İlisu ayrıca kiçik əyalət olur. Dağıstan hakimiyyətləri 1–2 ayrıca neytral zona kimi göstərilir. Onlar Rusiyaya birləşdirilmir, çünki bu, 1747 üçün anaxronizm olardı.
6. **`provinces.png` build-ə düşmür.** Mənbə şəkli `public/`-dən `assets/map/`-ə köçür. Brauzer yalnız `province-ids.png`-i yükləyir.
7. **Xəritə çərçivəsi indidən təxminən 37°N-ə qədər genişlənir.** Cənubi Azərbaycan xanlıqları sonradan əlavə olunanda xəritəni yenidən rasterləşdirmək lazım olmayacaq. Hələlik bu ərazi Qacar və ya Əfşar zonası kimi göstərilir.
8. **Türkmənçay tarixi:** `events.json`-da mənbə ilə dəqiqləşdiriləcək. Ümumi qəbul olunan tarix 10 fevral (köhnə stil), yəni 22 fevral 1828-dir, amma bu hələ mənbə ilə yoxlanmayıb. Oyunun sonu ay səviyyəsindədir (1828-02), ona görə oyuna təsiri yoxdur.

## Açıq suallar (ilkin variant; cavablar yuxarıdadır)

1. **Qalan 8 xanlıq sərhədi haradan gəlsin?**
   - (a) Tomkeev 1901 xəritəsini QGIS-də georeferens edib əl ilə rəqəmsallaşdırmaq. Bu ən dəqiq və PD yoldur, amma "tam avtomatik" deyil.
   - (b) Müasir rayon birləşmələri. Avtomatikdir, amma lisenziyası share-alike-dır və tarixi dəqiqliyi zəifdir.
   - (c) Kənd → ən yaxın qonşu üsulunu xanlıq səviyyəsində də tətbiq etmək. Avtomatikdir, CC0-dır, sərhədi təxminidir.
2. **ODbL / CC BY-SA qəbul edilirmi?** OSM və ya geoBoundaries AZE istifadə olunarsa, repodakı GeoJSON və ehtimalən `provinces.png` share-alike şərtlərinə düşər. Hüquqi qiymətləndirmə yoxlanmayıb.
3. **Rəqəmsallaşdırılmış datanı OHM-ə geri vermək?** Bu, hesab tələb edir. Mən hesab yaratmadım, qərar istifadəçinindir.
4. **1747 Gürcüstanı:** ayrıca Kartli və Kaxeti, yoxsa sadələşdirilmiş vahid "Kartli-Kaxeti" zonası? OHM yalnız 1762+ verir.
5. **Dağıstan və İlisu:** Tarku, Qaytaq, Avar, İlisu ayrıca neytral əyalətlər olsun, yoxsa "Rusiya sərhəd zonası"na birləşsin? OHM-də yoxdurlar.
6. `provinces.png` statik build-ə düşsün, yoxsa yalnız `province-ids.png`? Bu, 2 MB büdcəsinə və mənbə şəffaflığına təsir edir.
7. Xəritə çərçivəsi: Cənubi Azərbaycan xanlıqları sonrakı mərhələdədir. Çərçivə indidən cənubu (Təbriz, Ərdəbil, ~37°N) daxil etsin ki, sonradan yenidən rasterləşdirmək lazım olmasın?
8. OHM tarix ziddiyyəti: 1828-02-22 və 1828-02-28. Türkmənçay və xanlıqların ləğvi tarixi `events.json`-da mənbə ilə dəqiqləşdirilməlidir.

## Sübut / istinadlar

- OHM Overpass: `https://overpass-api.openhistoricalmap.org/api/interpreter`. Sorğular: `reference/ohm/q1.txt`, `q2.txt`, `q3.txt`. Cavablar: `reference/ohm/*.json`.
- OHM relation-ları: https://www.openhistoricalmap.org/relation/2958070, https://www.openhistoricalmap.org/relation/2958068 (və yuxarıdakı digər id-lər).
- OHM lisenziyası: https://www.openhistoricalmap.org/copyright
- OHM reuse: https://wiki.openstreetmap.org/wiki/OpenHistoricalMap/Reuse
- Commons metadata: `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata` (fayl adları yuxarıdakı cədvəldə).
- Tomkeev: https://commons.wikimedia.org/wiki/File:Map_of_Caucasus_with_the_borders_1801-1813.JPG
- Natural Earth: https://www.naturalearthdata.com/about/terms-of-use/. Fayllar: https://github.com/nvkelso/natural-earth-vector (`geojson/ne_50m_land.geojson`, `ne_50m_lakes.geojson`).
- historical-basemaps: https://github.com/aourednik/historical-basemaps (`index.json`, GPL-3.0).
- geoBoundaries: https://www.geoboundaries.org/ və `https://www.geoboundaries.org/api/current/gbOpen/{ISO}/{ADM}/`.
- npm metadata: `npm view <paket> version license dist.unpackedSize` (d3-geo, osmtogeojson, polygon-clipping, canvas, @napi-rs/canvas, mapshaper, @turf/turf, proj4).
