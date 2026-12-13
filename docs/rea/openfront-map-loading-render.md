# OpenFrontIO — Xəritənin hazırlanması, yüklənməsi və render-i
Səviyyə: L1 (açıq kod)   ·   Tarix: 2026-10-24
Repo: `openfrontio/OpenFrontIO`, commit `817c12927c4ec34ec68c74c780a74a14fb776d09` (2026-10-23), `reference/OpenFrontIO/`
Lisenziya: kod **AGPL v3** (əlavə atribusiya şərtləri ilə), `/resources` asset-ləri **CC BY-SA 4.0**, `/proprietary` **All Rights Reserved** (bax `LICENSING.md`). Bu hesabatda kod yoxdur; yalnız öz sözlərimizlə izah və qısa psevdokod. `src/`-ə heç nə köçürülmür.

Qeyd: şəbəkə problemlərinə görə klon `--filter=blob:limit=200k` + sparse checkout ilə edildi. `resources/`, `proprietary/`, `map-generator/assets/` (PNG mənbələr, `.bin` çıxışlar) yüklənmədi; yalnız kod və mətn faylları oxundu. Fayl ölçüləri ilə bağlı rəqəmlər manifest-dən hesablanıb, ölçülməyib.

---

## Problem

Real coğrafi xəritəni (Avropa, dünya, Böyük Britaniya və s.) brauzerdə:
1. bir dəfəlik **hazırlamaq** (şəkil → oyun formatı),
2. tez **yükləmək** və həm simulyasiyaya (core), həm render-ə vermək,
3. milyonlarla tile-ı 60 FPS-də **çəkmək**, ərazi sahibliyini və sərhədləri hər tick yeniləmək,
4. siçan klikini tile-a çevirmək.

OpenFront real-time, tile əsaslı oyundur (hər piksel = bir tile, sahiblik tile səviyyəsində dəyişir). Bizim oyun isə növbəli və **əyalət (province) əsaslıdır** — bu fərq aşağıdakı qərarların əksəriyyətini müəyyən edir.

---

## Onların həlli

### 1. Hazırlama pipeline-ı (build-time, Go)

- **Alət:** `map-generator/` qovluğunda Go proqramı (`main.go`, `map_generator.go`, `layers.go`). `npm run gen-maps` ilə işə düşür. Runtime-da yox, developer maşınında işləyir; çıxışlar repoya commit olunur (`map-generator/README.md`).
- **Giriş:** hər xəritə üçün `assets/maps/<ad>/image.png` + `info.json` (ad, kateqoriyalar, `nations` — ölkə adı, bayraq, başlanğıc koordinatı; opsional `layers`). Mənbə şəkil böyük dünya xəritəsindən GIMP ilə kəsilir (README).
- **Piksel → ərazi qaydası** (`map_generator.go` 89–105, 138–166): yalnız **mavi kanal** oxunur, ona görə qrayskeyl şəkil də işləyir.
  - alpha < 20 və ya B = 106 → su;
  - tam qara (#000) → keçilməz (impassable);
  - qalan hər şey → quru; "magnitude" (hündürlük) = (B 140..200 aralığına sıxılır − 140) / 2 → 0..30. 0–9 düzən, 10–19 dağətəyi, 20–30 dağ.
- **Təmizləmə:** 30 tile-dan kiçik adalar və 200 tile-dan kiçik göllər silinir (`map_generator.go` 16–18, `removeSmallIslands`, `processWater`). Sahil tile-ları işarələnir; su tile-ları üçün BFS ilə "quruya Manhattan məsafəsi" hesablanır (dərinlik rənglənməsi üçün, 358–400). Ölçülər 4-ün misli olur.
- **Çıxış formatı** (`map_generator.go` 630–680, `main.go` 138–230):
  - `map.bin` — **1 bayt/tile**, sətir-üzrə (index = y·width + x), heç bir header yoxdur. Bit 7 = quru, bit 6 = sahil, bit 5 = okean, bit 0–4 = magnitude (su üçün məsafə/2). Keçilməz = quru + magnitude 31.
  - `map4x.bin` (yarım en/hündürlük), `map16x.bin` (dörddəbir) — mini-xəritə və "compact" oyun rejimi üçün aşağı ayırdetmələr.
  - `manifest.json` — `info.json` + hər üç miqyas üçün `width`, `height`, `num_land_tiles`.
  - `thumbnail.webp` — menyu üçün önizləmə.
  - opsional dekorativ `layers` → `<id>.webp` və `<id>.4x.webp` (lossy WebP q90; `layers.go` 10–13 — PNG-dən ~9x kiçik olduğu qeyd olunub).
  - Kod generasiyası: `Maps.gen.ts` (xəritə enum-u) və `en.json`-a xəritə adları yazılır.
  - Header-li "combined binary" funksiyası mövcuddur, amma istifadə olunmur (`map_generator.go` 820–864).
- **Sıxılma:** binary faylın özündə sıxılma yoxdur; ölçü = en × hündürlük bayt (məs. Avropa 2904×1672 ≈ 4.9 MB xam). Ötürmədə sıxılmanın CDN/HTTP gzip/brotli tərəfindən edildiyini güman edirik — kodda bunu təsdiqləyən yer tapmadıq.

### 2. Runtime-da yükləmə

- **Fetch** (`packages/shared/src/FetchGameMapLoader.ts` 28–68): xəritə adından URL qurulur, `manifest.json` → `response.json()`, `.bin` → `arrayBuffer()` → `Uint8Array`. Lazy funksiyalar şəklindədir və Map-də keşlənir. Layer şəkilləri `ImageBitmap` kimi yüklənir.
- **Hansı fayllar:** normal oyun `map.bin` + `map4x.bin`, compact oyun `map4x.bin` + `map16x.bin` (`packages/shared/src/GameMapLoader.ts` 31–43). Compact rejimdə manifest koordinatları 2-yə bölünür (`TerrainMapLoader.ts` 56–88).
- **Data strukturu** (`packages/engine-lib/src/game/GameMapImpl.ts` 9–35, 203–303):
  - `terrain: Uint8Array` — yuxarıdakı bit formatı, **dəyişməz** (nadir hallarda nüvə zərbəsi quru→su edir).
  - `state: Uint16Array` — **dəyişkən**: bit 0–11 sahib ID (maks 4095 oyunçu), bit 13 radioaktiv tullantı, bit 14 müdafiə bonusu.
  - Tile istinadı (`TileRef`) sadəcə düz massiv indeksidir; `y → sətir başlanğıcı` cədvəli vurmanı aradan qaldırır.
  - Uzunluq yoxlaması: bufer ölçüsü en×hündürlüyə bərabər olmalıdır (`TerrainMapLoader.ts` 121–137).
- **Core ↔ client paylaşımı:**
  - Simulyasiya Web Worker-də işləyir (`packages/engine/src/worker/Worker.worker.ts`). Worker heç vaxt özü fetch etmir — client faylları yükləyib `init` mesajında ötürür (`packages/engine-api/src/game/MapFiles.ts` 3–15).
  - Client öz tərəfində eyni bin-lərdən **ikinci GameMap güzgüsü** qurur (`src/client/TerrainMapFileLoader.ts` 17–29).
  - Hər tick worker dəyişən tile-ları `[ref, (terrain<<16)|state]` cütləri kimi `Uint32Array`-ə yığır (`GameImpl.ts` 652–668) və **transferable buffer** kimi (kopyasız) göndərir (`Worker.worker.ts` 133–145). Client güzgünü yeniləyir və "dəyişən tile-lar" siyahısını render-ə ötürür (`src/client/view/GameView.ts` 247–258).

### 3. Render

- **Texnologiya:** xalis **WebGL2**, kitabxanasız; 30-dan çox "pass" (`src/client/render/gl/passes/`). Simulyasiya ~10 Hz, render 60 FPS (`src/client/render/CLAUDE.md`). Render "push" modelindədir: pass-lar oyun vəziyyətini özləri oxumur, setter-lərlə data alırlar.
- **Terrain qatı** (`TerrainPass.ts` 1–9, 69–73; `utils/ColorUtils.ts` 102–197): CPU-da hər terrain baytı bir dəfə RGBA rəngə çevrilir (quru/su, sahil = qum, magnitude-a görə düzən/dağətəyi/dağ tonu, su dərinliyinə görə tünd), bir `RGBA8` teksturaya yüklənir, **NEAREST** filtr ilə tək bir dördbucaqlıda (quad) çəkilir. Dəyişiklik nadirdir (yalnız düzbucaqlı sub-upload).
- **Ərazi (territory) qatı** (`TerritoryPass.ts`, `shaders/map-overlay/territory.frag.glsl` 6–45): tile state bütöv xəritə ölçülü **R16UI integer tekstura**dır. Fragment shader tile-ın sahib ID-sini oxuyur və **palitra teksturasından** (1 piksel = 1 oyunçu rəngi) rəng götürür; sahibsiz tile `discard` olunur. Yəni oyunçunun rəngini dəyişmək üçün xəritəni yenidən yükləmək lazım deyil — palitranın bir pikseli kifayətdir. Hover vurğulaması da sadəcə uniform-dur (`uHighlightOwner`).
- **Yeniləmə:**
  - İlk yükləmə / seek: bütöv `texSubImage2D`.
  - Canlı dəyişikliklər: "dirty-row bbox" əvəzinə **GPU scatter pass** (dəyişən tile-lar POINTS kimi FBO-ya yazılır) — dəyişikliklər xəritəyə səpələnmiş olsa da xərc sabitdir (`TerritoryPass.ts` 76–90, 340–370).
  - **Drip bucket-lər:** bir tick-in dəyişiklikləri tile ref-in hash-i ilə 9 vedrəyə bölünür (`render-settings.json` 354), hər render kadrında bir vedrə tətbiq olunur — şəbəkə titrəməsini hamarlayır, ərazi "axaraq" böyüyür (`TerritoryPass.ts` 97–104, 231–310).
- **Sərhədlər** (`BorderComputePass.ts` 1–13, `shaders/border-compute/border-compute.frag.glsl` 23–68): tile ayırdetməsində ayrıca pass hər tile üçün 4 qonşunun sahibini müqayisə edir; fərqlidirsə sərhəd. Nəticə `RGBA8` "border flag" teksturasına yazılır, digər pass-lar onu oxuyur. Qonşu ilə münasibət (müttəfiq/düşmən) `ownerA × ownerB` münasibət teksturasından götürülür; vurğulanan oyunçu üçün sərhəd N-tile radiusla qalınlaşdırılır. Tile dəyişəndə yalnız həmin tile-ın sərhədi yenidən hesablanır (patch).
- **Kamera / zoom / pan** (`src/client/TransformHandler.ts`, `render/gl/Camera.ts` 1–23): vəziyyət = `scale` + `offsetX/Y` (dünya koordinatında mərkəz). Kamera dünya→clip `mat3`-ünü vertex shader-ə verir. Zoom kursora doğru edilir (zoom nöqtəsi əvvəl və sonra eyni dünya nöqtəsində qalsın deyə offset düzəldilir), miqyas 0.2–20 aralığında sıxılır (`TransformHandler.ts` 300–322), animasiyalı zoom eksponensial yumşaltma ilə (276–296). Input GL canvas-da deyil, üstündəki şəffaf div-də tutulur (`render/CLAUDE.md`, "Camera + input").
- **Ad yerləşdirmə** (`packages/engine/src/game/NameBoxCalculator.ts` 48–200): oyunçu adı ərazinin içinə sığan **ən böyük düzbucaqlının** (histogram üsulu) mərkəzinə qoyulur; font ölçüsü düzbucaqlıya görə. Bu, worker-də hər 30 tick-dən bir hesablanır (`GameRunner.ts` 265).

### 4. Piksel → tile (klik testi)

`TransformHandler.ts` 122–140: ekran koordinatı əvvəl canvas koordinatına (bounding rect çıxılır), sonra kamera tərsinə çevrilir, nəticə `floor` edilir:

```
canvas = screen - canvasRect.topLeft
worldX = (canvas.x - viewW/2) / scale + offsetX
worldY = (canvas.y - viewH/2) / scale + offsetY
tile   = (floor(worldX), floor(worldY));  if outOfMap -> null
ref    = tile.y * mapW + tile.x
owner  = state[ref] & OWNER_MASK       // CPU güzgüsündən, GPU-dan oxu yoxdur
```

Hover (`controllers/HoverHighlightController.ts` 40–56) eyni yolla sahib ID-ni tapıb render-ə yalnız `setHighlightOwner(id)` göndərir. GPU picking yoxdur — CPU-dakı massivdən birbaşa oxunur.

### 5. Performans fəndləri (xülasə)
- 1 bayt/tile terrain + 2 bayt/tile state; obyekt yox, typed array.
- Dəyişməz terrain və dəyişkən state ayrı massivlərdə və ayrı teksturalarda.
- Rəng = indeks → palitra lookup; rəng dəyişikliyi O(1).
- Worker → main arasında transferable buffer (kopya yox).
- Delta yeniləmə (yalnız dəyişən tile-lar), scatter upload, drip bucket.
- Sərhədlər GPU-da tile ayırdetməsində bir dəfə hesablanır və keşlənir.
- Çoxlu ayırdetmə (1x / 4x / 16x) mini-xəritə və zəif cihazlar üçün.
- NEAREST filtr: hər zoom-da piksel kəskin, mipmap yoxdur.
- Dekorativ şəkillər lossy WebP.

---

## Güclü və zəif tərəflər

**Güclü:**
- Mənbə formatı sadədir (bir PNG + JSON); bütün ağır iş build-time-dadır; runtime-da decode demək olar ki, yoxdur (bayt = tile).
- Core yalnız typed array görür, render-dən tam ayrıdır; eyni xəritə həm worker-də, həm client güzgüsündə istifadə olunur — deterministiklik üçün yaxşı.
- İndeks + palitra yanaşması sahiblik/rəng dəyişikliyini ucuzlaşdırır.
- Klik testi trivialdır və GPU-dan asılı deyil.

**Zəif (bizim baxımdan):**
- Xam `.bin` faylları böyükdür (milyonlarla bayt), CDN sıxılmasına güvənir. Bizim 2 MB büdcəyə uyğun deyil, əgər eyni ayırdetmə götürülsə.
- Xalis WebGL2 + 30+ pass, scatter, drip bucket — real-time, minlərlə tile/tick üçün qurulub. Növbəli, ~40 əyalətli oyun üçün həddən artıq mürəkkəbdir.
- Ərazi sahibliyi tile səviyyəsindədir; "əyalət" anlayışı yoxdur. Bizə əyalət qonşuluq qrafı lazımdır, onlarda isə bu, implisit (tile qonşuluğu).
- Terrain hündürlükdən (mavi kanal) çıxarılır — vizual və mexaniki terrain bir mənbədədir; bizdə mexaniki terrain əyalət səviyyəsində data (mənbəli) olmalıdır.
- Go alətçiliyi əlavə dil/toolchain tələb edir.

---

## Bizim layihəyə uyğunlaşdırma qərarı

Kontekst: `public/map/provinces.png` (hər əyalət unikal RGB), `terrain.png` (yalnız vizual), ~40 əyalət, PixiJS v8, növbəli (1 növbə = 1 ay), statik hostinq, ilk yükləmə < 2 MB, `src/core` render/ui-dən import etmir.

### Götürürük
1. **Build-time hazırlama, runtime-da minimum iş.** Bizim `scripts/build-map.ts` (Node, `src/`-dən kənar; asılılıq kimi PNG decoder lazım olacaq — əlavə etməzdən əvvəl soruşulmalıdır, məs. `pngjs`) `provinces.png`-ni oxuyub:
   - rəng → əyalət ID cədvəlini `data/provinces.json` ilə yoxlayır (naməlum rəng, istifadə olunmayan rəng, çox kiçik fraqment — onların min-ada/min-göl yoxlamasının analoqu → build xətası);
   - **qonşuluq qrafını** (4-qonşu piksel müqayisəsi ilə) `data/adjacency.json`-a yazır — bu, core-un yeganə "xəritə" datasıdır;
   - hər əyalət üçün **ad etiketi nöqtəsini** (ən böyük daxili düzbucaqlı və ya ona yaxın üsul, onların NameBoxCalculator ideyası) və bounding box-u hesablayır;
   - render üçün **ID xəritəsi** çıxarır (aşağıya bax).
2. **İndeks + palitra (LUT) rənglənməsi.** Render-də hər piksel əyalət ID saxlayır; rəng `LUT[provinceId] → owner → khanate rəngi` vasitəsilə gəlir. Sahiblik dəyişəndə yalnız ~40 elementli LUT yenilənir, xəritə yox. Hover/seçim vurğulaması da LUT və ya uniform dəyişikliyi ilə olur.
3. **Sərhəd = qonşu ID fərqi.** Əyalət sərhədi: qonşu pikselin ID-si fərqlidir. Xanlıq sərhədi: qonşu pikselin **sahibi** fərqlidir (qalın xətt). Növbəli oyunda bunu hər növbə sonunda bir dəfə hesablamaq kifayətdir.
4. **Kamera modeli:** `scale` + mərkəz offset, kursora doğru zoom, miqyası sıxmaq (bizim xəritə kiçik olduğundan təxminən 0.5–8 kifayətdir), NEAREST filtr. PixiJS-də bu, xəritə `Container`-in `scale`/`position`-u ilə edilir; input ayrı controller-dədir, render pass-ları input oxumur.
5. **CPU-da klik testi:** ekran → dünya tərs transformu, `floor`, ID massivindən oxu. GPU picking yoxdur. ID massivi render modulunda (`src/render/`) saxlanır.
6. **Push modeli:** render `GameState`-dən növbə bitəndə "əyalət → sahib" xəritəsini alır və LUT-u yeniləyir; render heç vaxt core-a yazmır.

### Sadələşdiririk
1. **Core heç bir piksel görmür.** OpenFront-da core tile massivi ilə işləyir; bizdə core yalnız `provinces.json` + `adjacency.json` + `GameState` (əyalət → sahib, qoşun və s.) ilə işləyir. Piksel xəritəsi yalnız `src/render/`-dədir. Qızıl qayda avtomatik qorunur, testlər PNG-siz işləyir.
2. **Bitfield yox (core-da).** Onların `Uint16` state bit-paketləməsi əvəzinə core-da immutable obyekt/massivlər (save/load və oxunaqlıq üçün). Bit-paketləmə yalnız render teksturasında (məs. R kanalında ID) ola bilər.
3. **ID xəritəsinin çatdırılması:** iki variant, birincisi tövsiyə olunur:
   - (a) Build-time indeksli **8-bit PNG** (palitralı; ~40 əyalət < 256). Düz rəngli sahələr PNG-də çox yaxşı sıxılır (onların xam `.bin`-indən xeyli kiçik). Runtime-da `createImageBitmap(..., { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })` + `getImageData` və ya R kanalının birbaşa ID kimi oxunması.
   - (b) Xam `Uint8` `.bin` (onların üsulu) — sadə, amma GitHub Pages-də `.bin` üçün gzip-in tətbiq olunacağı təsdiqlənməyib; ölçü riski var.
   Hər iki halda yükləmədə yoxlama: bufer ölçüsü = en × hündürlük (onların `genTerrainFromBin` yoxlamasının analoqu), naməlum ID → xəta.
4. **Render yolu:** ilk mərhələdə **CPU recolor**: növbə bitəndə ID massivindən (LUT ilə) RGBA bufer qurulur və bir Pixi `Texture`-ə yüklənir (1–2 Mpx üçün bir neçə ms; ayda bir dəfə — problem deyil). Bu, Canvas fallback-da da işləyir. Əgər profil göstərsə ki, lazımdır, ikinci mərhələdə Pixi v8 custom `Filter`/shader: ID teksturası + LUT teksturası, sərhəd qonşu-müqayisəsi shader-də (onların BorderComputePass ideyası).
5. **Tək ayırdetmə.** `map4x/map16x` yerinə bir `provinces` xəritəsi; mini-xəritə lazım olsa, eyni teksturanın kiçildilmiş görünüşü.
6. **Terrain:** `terrain.png` yalnız vizual alt qatdır (onların TerrainPass/MapLayerPass kimi — terrain altda, ərazi rəngi yarımşəffaf üstdə). Mexaniki relyef (dağ, düzən, meşə) `provinces.json`-da əyalət sahəsi kimi, mənbə/`confidence` ilə — piksel rəngindən çıxarılmır. Vizual qat lossy WebP ola bilər (onların q90 qərarı ölçü büdcəsi üçün faydalıdır; WebP dəstəyi bütün müasir brauzerlərdə var).

### Rədd edirik
- Web Worker-də simulyasiya və transferable delta axını — növbəli oyunda növbə hesablaması millisaniyələrdir; lazım olsa sonra əlavə olunar.
- GPU scatter pass, drip bucket-lər, dirty-row/rect upload — real-time üçündür; bizdə növbədə bir dəfə tam yeniləmə kifayətdir.
- Mavi kanaldan hündürlük kodlaşdırması, BFS su dərinliyi, ada/göl avtomatik silinməsi (bunun əvəzinə build-time xəbərdarlıq/xəta).
- Xalis WebGL2 və 30+ pass arxitekturası — PixiJS v8 bizim seçimimizdir.
- Go toolchain — skript TypeScript/Node-da olur.
- Onların asset-ləri (xəritə PNG-ləri, `.bin`, thumbnail) — lisenziya (CC BY-SA / proprietar) və mövzu baxımından istifadə olunmur; kod AGPL — kopyalanmır.

### Təklif olunan modul bölgüsü (yalnız plan, kod yazılmayıb)
- `scripts/build-map.ts` → `data/adjacency.json`, `data/province-labels.json`, `public/map/province-ids.png`
- `src/core/` → yalnız `provinces.json`/`adjacency.json` tipləri və state; piksel yoxdur.
- `src/render/map/ProvinceMap.ts` → ID massivi, LUT, recolor/texture, sərhəd hesablanması.
- `src/render/map/Camera.ts` → zoom/pan, `screenToWorld`, `pickProvince(x, y)`.
- Vitest: qonşuluq qrafının simmetrikliyi, klik testinin tərs transform düsturu, LUT recolor-un düzgünlüyü (kiçik sintetik ID massivi ilə).

---

## Açıq suallar
1. `provinces.png`-nin hədəf ayırdetməsi nədir? (~40 əyalət üçün 1024–2048 px en kifayət görünür; ölçü büdcəsi buna bağlıdır.)
2. Runtime-da PNG decode zamanı brauzerlərin rəng profili konversiyası RGB dəyərlərini dəyişə bilərmi? `colorSpaceConversion: 'none'` ilə test lazımdır; ehtiyat üçün build-time indeksli PNG (ID birbaşa R kanalında) bu riski azaldır.
3. GitHub Pages `.bin` (`application/octet-stream`) fayllarını gzip ilə verirmi? Təsdiqlənməyib — variant (a) PNG-ni seçmək üçün bir səbəb də budur.
4. PixiJS v8-də integer teksturalar (R8UI/`usampler2D`) və custom filter-lərin WebGL/WebGPU/Canvas fallback-da eyni işləməsi yoxlanmayıb; buna görə ilk mərhələ CPU recolor-dur.
5. PNG decode üçün build-time asılılıq (məs. `pngjs`) — layihə qaydasına görə əlavə etməzdən əvvəl təsdiq lazımdır.
6. Dəniz/göl (Xəzər) və "keçilməz" sahələr ayrı psevdo-əyalət ID-ləri kimi kodlaşdırılmalıdırmı (onların keçilməz = xüsusi dəyər ideyası)? Tövsiyə: ID 0 = xəritədən kənar, ayrıca ID-lər = dəniz zonaları.
7. Yoxlanmayanlar: onların `.bin` fayllarının real ölçüləri (blob-lar yüklənmədi), CDN sıxılması, `territory.frag.glsl`-in 45-ci sətirdən sonrakı hissəsi (pattern/skin detalları) və drip bucket-in dəqiq zamanlaması — bu hissələr yalnız kod şərhlərindən və `render/CLAUDE.md`-dən oxunub.
