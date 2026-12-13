# Unciv — Ruleset JSON strukturu, "Uniques", validasiya, lokalizasiya və hadisələr
Səviyyə: L1 (açıq kod + JSON data)   ·   Tarix: 2026-12-13
Repo: `yairm210/Unciv`, commit `5a2e2548eef1a31c52b76b9c1ebe60889cd8ebd7` (2026-12-08), `reference/Unciv/`
Lisenziya: **MPL 2.0** (fayl səviyyəli copyleft: Unciv fayllarını köçürsək, həmin fayllar MPL altında qalmalıdır). Biz heç bir faylı və kod blokunu köçürmürük. Burada yalnız öz sözlərimizlə izah və qısa psevdokod var. JSON data Civ V-dən ilhamlanıb: mətnləri və adları da götürmürük.

Qeyd: klon `--depth 1 --filter=blob:limit=200k --sparse` ilə edildi. Yalnız `android/assets/jsons/`, `core/src/com/unciv/models/ruleset/`, `core/src/com/unciv/models/translations/`, `docs/` yükləndi. Aşağıda yollar `reference/Unciv/`-ə nisbətəndir; qısalıq üçün `R/` = `core/src/com/unciv/models/ruleset/`, `T/` = `core/src/com/unciv/models/translations/`, `J/` = `android/assets/jsons/Civ V - Gods & Kings/`.

---

## Problem

Strategiya oyununda yüzlərlə obyekt (qoşunlar, binalar, millətlər, texnologiyalar, hadisələr) və onların effektləri var. Bunlar:
1. koddan ayrı, **data** kimi saxlanmalı;
2. bir-birinə etibarlı şəkildə **istinad** etməli (bina → tələb olunan texnologiya, qoşun → yüksəldiyi qoşun);
3. "+2 qızıl, əgər müharibədəsənsə" kimi **effekt və şərtləri** kodda hər obyekt üçün ayrıca `if` yazmadan ifadə etməli;
4. yükləmə zamanı **yoxlanmalı** (qırıq istinad, səhv yazılmış parametr);
5. **tərcümə oluna** bilməli;
6. mod-larla **genişləndirilə / dəyişdirilə** bilməli.

Bizim üçün 1–5 vacibdir. 6 (mod) MVP-də yoxdur, amma "ssenari" (fərqli başlanğıc ili) üçün eyni nümunə işə yarayır.

---

## Onların həlli

### 1. Ruleset JSON-larının təşkili

- **Bir fayl = bir obyekt növü**, kökdə massiv: `Units.json`, `Buildings.json`, `Nations.json`, `Terrains.json`, `Techs.json`, `Events.json`, `Policies.json`, `Eras.json` və s. (`J/` altında 25 fayl). Fayl adlarının siyahısı kodda bir `enum`-dadır (`R/Ruleset.kt` 50–100, `RulesetFile`), yəni naməlum fayl adı validator tərəfindən tutulur (`R/validation/RulesetValidator.kt` 760, `checkUnknownJsonFilenames`).
- JSON-da **şərhlərə icazə var** (`//`, `/* */`), çünki libGDX-in yumşaq JSON parser-i istifadə olunur (`J/Units.json` 1–6). Bu, standart JSON deyil.
- **Ortaq baza** (`R/RulesetObject.kt`): hər obyektdə `name`, `uniques` (sətir massivi), `civilopediaText` (ensiklopediya üçün formatlı sətirlər) və yükləmə zamanı yazılan `originRuleset` (hansı mod-dan gəldiyi). Statları olan obyektlər (bina, ərazi) əlavə olaraq `NamedStats` (`food`, `gold`, `culture`...) sahələrini miras alır.
- **Ayrı `id` yoxdur. Açar `name`-dir**, həm də oyunçuya göstərilən ingiliscə addır. Yükləmədə hər fayl `name → obyekt` xəritəsinə çevrilir (`R/Ruleset.kt` 210–222, `createHashmap`). Eyni adlı iki obyekt olarsa, sonuncu **səssizcə** birincini əvəz edir (xəbərdarlıq yoxdur).
- **İstinadlar adla edilir**, sadə sətir sahələri ilə: `requiredTech`, `obsoleteTech`, `upgradesTo`, `replaces`, `uniqueTo`, `unitType` (`J/Units.json` 7–50), `prerequisites` (`J/Techs.json` 27), `personality` (`J/Nations.json` 17). Bəzi istinadlar isə uniques mətninin içində kvadrat mötərizədə gizlənir (məs. "May upgrade to [Archer] …").
- Texnologiyalar istisnadır: `Techs.json` sütunlar (`TechColumn`) massividir, hər sütunda texnologiyalar var. Loader onları düz xəritəyə açır və sütunun dəyərlərini default kimi ötürür (`R/Ruleset.kt` 500–512).

### 2. "Uniques" sistemi: effekt və şərtlər mətn şablonu kimi

Bu, Unciv-in mərkəzi ideyasıdır. Hər effekt bir **ingiliscə cümlədir**. Cümlədə parametrlər `[...]`, şərtlər (conditional/modifier) isə `<...>` içindədir:

- Effekt: `"[+2 Gold] from [Farm] tiles [in all cities]"`
- Şərtli effekt: `"[+10]% [Production] <when at war>"`
- Hadisə şərti: `"Only available <if tutorials are enabled> <when number of [Units] is more than [0]>"` (`J/Events.json` 11–14)

**Necə parse olunur** (`R/unique/Unique.kt` 19–35, `T/TranslationExtensions.kt` 429–565):
1. `<...>` hissələri ayrılır və hər biri öz-özlüyündə ayrıca `Unique` kimi parse olunur (rekursiv: şərtin özünün parametrləri ola bilər).
2. Qalan mətndə `[...]` içindəkilər parametr siyahısına çıxarılır. Mötərizələr boşaldılır və **"placeholder text"** alınır, məsələn `"[] from [] tiles []"`.
3. Bu placeholder açar kimi istifadə olunub `UniqueType` enum-unda tapılır (`R/unique/UniqueType.kt` 1225, `uniqueTypeMap`). Tapılmasa, `type = null` (naməlum unique) olur.

**`UniqueType` enum** (`R/unique/UniqueType.kt`, təxminən 640 dəyər, 1227 sətir) — tək həqiqət mənbəyi:
- hər dəyərin şablonu var, parametr adları **tip adlarıdır**: `"[stats] from [tileFilter] tiles [cityFilter]"`;
- hansı obyektlərdə icazəli olduğu (`UniqueTarget`: `Global`, `Building`, `Unit`, `Event`, `EventChoice`, `Conditional`, `TriggerCondition`, `Triggerable`...) göstərilir; target-lər arasında miras var: `Building` → `Global` → `Triggerable` (`R/unique/UniqueTarget.kt` 11–51);
- flag-lar (gizli, və s.) və sənəd mətni var (bundan `docs/Modders/uniques.md` avtomatik yaradılır);
- köhnəlmiş şablonlar `@Deprecated(ReplaceWith(...))` ilə işarələnir (məs. 1148) və `UniqueAutoUpdater` mod faylını avtomatik yeni şablona çevirə bilir (`R/validation/UniqueAutoUpdater.kt`).

**Parametr tipləri** (`R/unique/UniqueParameterType.kt`, ~60 tip): `amount`, `positiveAmount`, `relativeAmount`, `stats`, `unit`, `buildingName`, `tech`, `era`, `event`, `cityFilter`, `tileFilter` və s. Hər tip validasiya funksiyası daşıyır. Funksiya ya "uyğundur" (null), ya da xəta dərəcəsi qaytarır: `RulesetInvariant` (hər yerdə səhvdir, məs. "abc" rəqəm deyil), `RulesetSpecific` (bu ruleset-də belə ad yoxdur), `PossibleFilteringUnique` (filtr sərbəst mətn də ola bilər) (`R/unique/UniqueType.kt` 1181–1196).

**Effektlərin icrası:** passiv effektlər lazım olduqda tipə görə sorğulanır (`getMatchingUniques(UniqueType.X, context)`). Birdəfəlik (triggerable) effektlər isə böyük bir `when (unique.type)` blokunda icra olunur (`R/unique/UniqueTriggerActivation.kt` 117+, 1505 sətir). Şərtlər də tip üzrə `when` ilə yoxlanır (`R/unique/Conditionals.kt` 28+). Təsadüfi şərt (`with [n]% chance`) növbə nömrəsi, unique və kontekstin hash-i ilə seed olunur (`Conditionals.kt` 19–25, 118). Yəni eyni növbədə nəticə sabit qalır.

### 3. Yükləmə, validasiya, mod-lar

**Yükləmə** (`R/Ruleset.kt` 485+): qovluqda hər `RulesetFile` üçün fayl varsa oxunur. Əvvəl `ModOptions.json` oxunur. Sahələr Kotlin sinfinin default dəyərlərinə düşür, yəni **çatışmayan sahə xəta deyil, defaultdur**. Yalnız `name` məcburidir: olmasa, exception atılır (`createHashmap`).

**Validasiya** iki qatlıdır (`R/validation/`):
1. `RulesetValidator.create` (sətir 79): ruleset **base**-dirsə `BaseRulesetValidator` (istinadları da yoxlayır), mod-dursa adi `RulesetValidator` (yalnız ruleset-dən asılı olmayan, "invariant" yoxlamalar; çünki mod tək başına natamamdır).
2. Hər növ üçün ayrıca funksiya: `addUnitErrors`, `addBuildingErrors`, `addEventErrors`... (`RulesetValidator.kt` 98–140). Nümunələr: "X özünə yüksəlir", "`replaces` var, amma `uniqueTo` yoxdur" (501–519). Base qatında isə "X tələb etdiyi `requiredTech` mövcud deyil", "`upgradesTo` mövcud deyil" (`BaseRulesetValidator.kt` 489–500).
3. Hər obyektin hər unique-i `UniqueValidator.checkUnique`-dən keçir (`UniqueValidator.kt` 91–173). Yoxlanır: tip tapıldımı; bu obyekt növündə icazəlidirmi; hər parametr icazəli tiplərdən birinə uyğundurmu (`getComplianceErrors`, 388–416); şərtlərin özü validdirmi; köhnəlmə; mötərizə sintaksisi. Naməlum unique üçün "bəlkə bunu nəzərdə tutmusunuz" təklifi mətn oxşarlığı ilə verilir (`TextSimilarity.kt`).
4. Nəticə **xəta siyahısıdır** (exception deyil): `RulesetErrorList`, dərəcələri `OK < WarningOptionsOnly < Warning < Error` (`RulesetErrorList.kt` 14–24). UI mod-u yalnız `Error` olduqda bloklayır. Mod müəllifi xəbərdarlıqları `SuppressWarnings` unique-i ilə susdura bilər (`Suppression.kt`).
5. Əlavə: `docs/Modders/schemas/*.schema.json` — redaktorda avtomatik tamamlama və tip yoxlaması üçün JSON Schema faylları (`docs/Modders/Type-checking.md`). Oyun özü bunları runtime-da istifadə etmir.

**Mod birləşdirmə** (`R/RulesetCache.kt` 148+, `R/Ruleset.kt` 224–297):
- Bir base ruleset seçilir (yoxdursa Vanilla), üstünə mod-lar ardıcıl `add` edilir.
- `add` hər növ üçün: əvvəl mod-un `ModOptions.<növ>ToRemove` siyahısındakıları (ad və ya filtr, `"All"` da ola bilər) silir, sonra mod-un obyektlərini **adla `putAll`** edir. Yəni eyni ad = tam əvəzləmə (sahə səviyyəsində birləşmə yoxdur), yeni ad = əlavə.
- `ModOptions`-da `isBaseRuleset`, `*ToRemove` siyahıları və rəqəmsal sabitlər (`constants`) var (`R/ModOptions.kt`).
- Birləşmədən sonra validator yenidən işləyir, bu dəfə istinad yoxlamaları ilə.

Psevdokod:
```
ruleset = clone(base)
for mod in mods:
    for kind in KINDS:
        ruleset[kind].removeWhere(obj matches any of mod.options[kind+"ToRemove"])
        ruleset[kind].putAll(mod[kind])          // ad üzrə əvəz/əlavə
errors = validate(ruleset, withCrossRefs = true)
if errors.any(severity == Error): mod-u rədd et / xəbərdar et
```

### 4. Tərcümə

- Ruleset JSON-ları **yalnız ingiliscə** yazılır. Tərcümələr ayrıdır: `jsons/translations/<Dil>.properties`, format `ingiliscə açar = tərcümə` (`English.properties` ~12 600 sətir).
- Açarlar **avtomatik yığılır**: `TranslationFileWriter` bütün JSON fayllarını gəzir, bütün sətir dəyərlərini (iç-içə massivlər də daxil) açar kimi götürür, üstəlik `UniqueType` şablonlarını əlavə edir (`T/TranslationFileWriter.kt` 207–265, 532+; `docs/Translating/Translation-generation.md`). Ad, rəng kodu kimi tərcümə olunmayan sahələr istisna siyahısındadır.
- Unique-lər **şablon səviyyəsində** tərcümə olunur: `"[stats] from every [tileFilter/specialist/buildingFilter] = Alle [...] geben [stats]"` (`German.properties` 2215). Runtime-da `String.tr()` cümlənin placeholder-ini tərcümədə tapır, sonra hər parametri **ayrıca** tərcümə edib yerinə qoyur. `<...>` şərtləri də ayrıca tərcümə olunur (`T/TranslationExtensions.kt` 73–110).
- Qayda: tərcümə olunan mətnin içində `[]{}<>` simvolları ola bilməz, çünki bunlar sintaksisdir.
- Validator müxtəlif növlərdə eyni adlı obyektlər üçün "tərcümə toqquşması" xəbərdarlığı verir (`RulesetValidator.kt` 556). Səbəb: açar ingiliscə mətnin özüdür.

### 5. Hadisələr (Events)

`R/Event.kt`, `J/Events.json`, `docs/Modders/Mod-file-structure/5-Miscellaneous-JSON-files.md` 130–160:
- `Event`: `name`, `text` (və ya `civilopediaText`), `presentation` (`Alert` = bloklayan popup, `None` = təsadüfi avtomatik seçim, `Floating` = tutorial tipli, hələ tam yazılmayıb), `uniques` (şərtlər), `choices`.
- `EventChoice`: `text`, `uniques` (həm şərtlər, həm effektlər bir massivdə), `keyShortcut`.
- **Tətik ayrıdır**: hadisənin özündə "nə vaxt" yoxdur. Hadisəni başqa yerdəki triggerable unique `"Triggers a [event] event"` işə salır (`UniqueType.kt` 967). Bu unique-ə tətik-şərti əlavə olunur: `<upon discovering [tech] technology>`, `<upon declaring war on [civFilter] Civilizations>`, `<upon entering the [era]>`... (`UniqueType.kt` 1001–1016). Həmçinin `before/after turn number [n]` (763–764), `with [n]% chance` (779).
- **Mövcudluq**: Event və EventChoice üzərində `"Only available <şərtlər>"` və `"Unavailable <şərtlər>"` (346–355). `getMatchingChoices`: hadisə əlçatan deyilsə `null`; əlçatan seçimləri filtrlə; `"Only the first available choice is offered"` varsa yalnız birincisini saxla (`switch/case` kimi).
- **AI**: seçim çəki ilə təsadüfi edilir, çəki `"[n]% weight to this choice for AI decisions"` unique-i ilə dəyişir (`UniqueType.kt` 1061).
- Seçim icrası: seçimin triggerable unique-ləri gəzilir, şərtləri ödənənlər icra olunur (`Event.kt` 50–60).

```
fire(eventName, civ):
    ev = ruleset.events[eventName]
    if not ev.conditionsHold(civ): return
    choices = ev.choices.filter(c => c.conditionsHold(civ))
    if ev.has("only first available"): choices = choices[:1]
    pick = civ.isHuman && ev.presentation==Alert ? askPlayer(choices)
                                                  : weightedRandom(choices, c.aiWeight)
    for u in pick.uniques where u.isTriggerable and u.conditionalsHold: execute(u)
```

---

## Güclü və zəif tərəflər

**Güclü:**
- Bir fayl = bir növ, kökdə massiv. Sadə, diff-dostu, mod-dostu.
- Effektlər data-dır: dizayner yeni binaya kod yazmadan mövcud effekt tiplərini birləşdirir. Şərtlər (`<...>`) istənilən effektə "yapışdırılır", bu da kombinator gücü verir.
- `UniqueType` enum-u tək həqiqət mənbəyidir: parser, validator, sənəd və tərcümə şablonu eyni yerdən yaranır.
- Validasiya xəta **siyahısı** qaytarır (ilk xətada dayanmır) və dərəcələrə bölünüb. "Invariant" ilə "ruleset-specific" ayrılığı natamam data-nı (mod-u) ayrıca yoxlamağa imkan verir.
- Hadisənin tətiyi ilə məzmunu ayrıdır: bir hadisəni bir neçə yerdən işə salmaq olur.
- `<...ToRemove>` + adla əvəzləmə sadə və başa düşülən override modelidir.

**Zəif:**
- **Ad = id = ingiliscə mətn.** Adı dəyişmək bütün istinadları və tərcümələri qırır. Eyni ad fərqli növlərdə toqquşur. Fayl daxilində təkrar ad səssizcə əvəzlənir.
- **Mətn şablonları tipsizdir.** Kompilyator heç nə yoxlamır, hər şey runtime regex/parse-dır. Yazı səhvi (`"[+2 Gold] form [Farm] tiles"`) yalnız validatorda "naməlum unique" kimi tutulur. Parametrlər sətirdir və hər istifadədə yenidən çevrilir (`toInt()`, `Stats.parse`).
- ~640 unique tipi, 1500 sətirlik `when` bloku, 800 sətirlik parametr tipləri. Böyük, monolit sistemdir və oyunun 10 ilini daşıyır.
- Çatışmayan sahə səssizcə default alır, yəni səhv yazılmış sahə adı (`"requiredTeck"`) ignore olunur. Bunu yalnız redaktordakı JSON Schema tutur.
- JSON-da şərhlər var, standart JSON deyil (standart parser-lə oxunmur).
- Tərcümə açarının ingiliscə mətn olması ingilis mətnində kiçik düzəlişin bütün dillərdə tərcüməni "itirməsi" deməkdir.
- Event `presentation: Floating` yarımçıqdır, "təkrarlanmayan hadisə" hələ TODO-dur (`Event.kt` 29). Tarixi hadisə zənciri üçün hazır deyil.
- Təsadüfi şərtin seed-i obyekt hash-lərinə əsaslanır. Bizim "bir seed → eyni oyun" tələbimiz üçün kifayət qədər açıq deyil.

---

## Bizim layihəyə uyğunlaşdırma qərarı

### Götürürük
1. **Bir fayl = bir növ, kökdə massiv** (artıq `data/*.json` belədir). Hər faylda **standart JSON** (şərh yoxdur). Şərhlər `notes` sahəsinə yazılır.
2. **Effekt/şərt data kimi, kombinator modeli**: effekt + ona yapışan şərtlər. Hadisə üçün: `trigger` (nə vaxt yoxlanır) + `conditions` (mövcudluq) + `choices[].effects`.
3. **Effekt növləri üçün tək həqiqət mənbəyi** (Unciv-in `UniqueType` enum-u kimi), amma TypeScript-də: bir discriminated union + hər `type` üçün bir handler xəritəsi. Handler xəritəsi `Record<Effect['type'], Handler>` kimi yazılır, yəni yeni tip əlavə edilib handler yazılmasa, kompilyator xəta verir.
4. **"Hansı effekt harada icazəlidir"** ideyası (`UniqueTarget`): ayrı union-lar. `BuildingModifier` (passiv, hər növbə), `EventEffect` (birdəfəlik), `Condition`. Tiplər səhv yerə qoyulmanın qarşısını kompilyasiya zamanı alır.
5. **İki qatlı validasiya, xəta siyahısı ilə**: (a) fayl/forma yoxlaması (invariant), (b) çarpaz istinad yoxlaması (bütün fayllar yükləndikdən sonra). Nəticə `ValidationIssue[]`, dərəcələri `error | warning`. Bütün xətalar bir dəfəyə göstərilir.
6. **AI üçün seçim çəkisi** (`aiWeight`) və **"yalnız ilk uyğun seçim"** rejimi (`exclusive: true`, bax aşağı).
7. Gələcək ssenari/mod üçün: **id ilə əvəz + `remove` siyahısı** modeli (MVP-də yazılmır, sxem buna mane olmamalıdır).

### Dəyişirik
1. **`name` əvəzinə sabit `id`.** Format: `^[a-z][a-z0-9_]*$` (yalnız ASCII; `ə, ş, ğ` yoxdur). Id fayl daxilində unikaldır, dəyişmir. Görünən ad ayrıca `name_az`/`name_en`-dədir. Səbəb: Azərbaycan dilli adlar, tarixi ad variantları (Şamaxı/Şemaxa), tərcümə müstəqilliyi. Təkrar id **error**-dur (Unciv-dəki kimi səssiz əvəz yox).
   - Növə görə prefiks qoymuruq (fayl artıq növü bildirir). İstinad sahəsinin adı isə hədəfi bildirir: `ownerId`, `capitalProvinceId`, `khanateId`, `requiresBuildingIds`. Validator sahə adından hədəf faylı bilir.
   - Hadisələr üçün CLAUDE.md nümunəsindəki kimi `<mövzu>_<il>`: `quba_shamakhi_1767`. Personajlar üçün `<ad>_<sülalə/xanlıq>`: `fatali_khan_quba`.
2. **Mətn şablonu əvəzinə tipli JSON obyektləri.** Unciv-in `"[+2 Gold] from [Farm] tiles <when at war>"` yanaşması bizə uyğun **deyil**:
   - TypeScript strict-də sətir parse-ı `any`-ə yaxın, tipsiz məlumat yaradır. Bizdə isə `switch (e.type)` ilə tam daralma (exhaustive narrowing) pulsuz gəlir;
   - regex parser və ~60 parametr tipi lazım deyil. Validator sadə type guard-dır;
   - mətn-açar tərcümə toqquşmaları yoxdur;
   - bizim effekt sayımız onlarla olacaq, yüzlərlə yox. Modder ergonomikası prioritet deyil.
   Unciv-in bir üstünlüyünü saxlayırıq: oyunçuya göstərilən effekt təsviri **tip üzrə şablondan** yaranır (i18n-də `effect.add_treasury = "Xəzinə: +{amount} sikkə"`), data-da yazılmır.
3. **Tərcümə inline `_az`/`_en`** (CLAUDE.md §4.5), ayrıca `.properties` faylı yox. Səbəb: 2 dil, data müəllifi tarixçidir, mətn mənbə ilə yanaşı durmalıdır. UI sətirləri (`"Növbəni bitir"`) `src/ui/i18n/` altında açar → `{az, en}` kimi saxlanır. `_en` boş olarsa: **warning**, `_az`-a fallback.
4. **Təsadüflük yalnız `rng.ts`-dən**, seed + növbə + hadisə id-si ilə (Unciv-in hash-ə əsaslanan seed-i əvəzinə). `chance` şərti core-da `rng`-ni state-dən götürür və yeni state qaytarır.
5. **Hadisə tətiyi hadisənin içində**, ayrı unique-də deyil. Bizim hadisələr tarixi təqvimə bağlıdır, "Triggers a [event] event" kimi dolayı yol lazımsızdır. Hadisə zənciri üçün isə `trigger_event` effekti saxlanılır.
6. **Çatışmayan məcburi sahə = error** (Unciv-də səssiz default). Naməlum sahə = warning (sahə adındakı yazı səhvini tutmaq üçün).

### Götürmürük
- Mətn-şablon "Uniques" dili, `[...]`/`<...>` parser-i, `UniqueParameterType` sistemi, filtr dili (`"in all cities"`, `"Land"`).
- `Deprecated` + avtomatik yeniləyici (bizdə xarici mod yoxdur; sxem dəyişəndə data-nı özümüz yeniləyirik). Köhnə formada qalan data-nı Vitest validasiya testi tutur.
- `civilopediaText` formatlı sətir sistemi (MVP-də `description_az/_en` kifayətdir).
- JSON Schema faylları (yeni asılılıq/alət tələb etmir, amma ikinci həqiqət mənbəyi yaradır; TS type guard-lar kifayətdir).

### Təklif olunan sxem

**Ortaq sahələr** (hər obyekt, `src/core/data/types.ts`-də `BaseRecord`):

| Sahə | Tip | Qayda |
|---|---|---|
| `id` | string | `^[a-z][a-z0-9_]*$`, fayl daxilində unikal |
| `name_az`, `name_en` | string | `name_az` məcburi, `name_en` boşdursa warning |
| `sources` | `{ ref: string; page?: number \| string; url?: string }[]` | `ref` `docs/sources.md`-dəki qısa ada uyğun olmalıdır (gələcəkdə yoxlanılacaq) |
| `confidence` | `"high" \| "medium" \| "low"` | `sources: []` olarsa `low` olmalıdır, əks halda **error** |
| `notes` | string? | daxili qeyd, tarixşünaslıq fərqləri; tərcümə olunmur |

Tarix formatı hər yerdə `"YYYY-MM"` (növbə = ay), `1747-01`..`1828-12` aralığında (personajların doğum tarixi istisnadır, daha erkən ola bilər). Format həmişə `"YYYY-MM"`-dir. Ay bilinmirsə `-01` yazılır və bu `notes`-da qeyd olunur.

**`provinces.json`**
```
{ id, name_az, name_en, color: "#RRGGBB" (provinces.png-də unikal),
  terrain: "plain"|"hill"|"mountain"|"forest"|"coast"|"steppe",
  baseTax: int, population: int, populationConfidence?: Confidence,
  resources: ("silk"|"salt"|"oil"|"grain"|...)[],
  ownerId1747: khanateId | null,  neighbors?: provinceId[],
  sources, confidence, notes }
```
Sahiblik **yalnız** buradadır (`ownerId1747`); xanlığın əyalət siyahısını validator/loader hesablayır. Bu, ikitərəfli dublikatın qarşısını alır. `neighbors` xəritədən avtomatik çıxarıla bilər. Verilərsə, simmetrik olması yoxlanılır.

**`khanates.json`**
```
{ id, name_az, name_en, capitalProvinceId, rulerId1747: characterId,
  dynasty_az, dynasty_en, playable: boolean, kind: "khanate"|"great_power",
  startTreasury: int, startStatus: "independent"|"vassal",
  overlordId?: khanateId, color: "#RRGGBB" (xəritə rəngi),
  sources, confidence, notes }
```
Qacar/Rusiya/Osmanlı da burada `kind: "great_power"` ilə olur (ayrı fayl yox).

**`characters.json`**
```
{ id, name_az, name_en, khanateId, born: "YYYY-MM"|null, died?: "YYYY-MM",
  fatherId?: characterId, role: "khan"|"heir"|"noble"|"general",
  traits: ("ambitious"|"cautious"|"pious"|...)[],
  stats?: { martial, diplomacy, admin }  // 0..10, oyun üçün => confidence low
  sources, confidence, notes }
```

**`units.json`** / **`buildings.json`**
```
unit:     { id, name_az, name_en, cost, upkeep, attack, defense, speed,
            availableTo?: khanateId[] | "all", requiresBuildingIds?: buildingId[],
            terrainBonus?: Partial<Record<Terrain, number>>, sources, confidence }
building: { id, name_az, name_en, cost, buildTurns, upkeep,
            requiresResource?: Resource, requiresBuildingIds?: buildingId[],
            modifiers: Modifier[], sources, confidence }
```

**Modifier (passiv, hər növbə)**: tipli union.
```
Modifier = { type: "tax_pct", value: int }
         | { type: "trade_income", resource: Resource, value: int }
         | { type: "fort_level", value: int }
         | { type: "recruit_pct", value: int }
```

**`events.json`**
```
{ id, title_az, title_en, text_az, text_en,
  historical: boolean,           // true => tarixi təqvim hadisəsi
  trigger: { kind: "date", from: "YYYY-MM", to?: "YYYY-MM" }
         | { kind: "monthly", chancePct: int },
  conditions: Condition,          // mövcudluq (Only available)
  oncePerGame: true, exclusive?: boolean,   // exclusive = Unciv-in "only first available choice"
  scope: { khanateId } | "all_khanates",
  choices: [{ id, text_az, text_en, conditions?: Condition,
              effects: EventEffect[], aiWeight: int (default 100) }],
  defaultChoiceId: string,        // AI/tarixi gedişat üçün
  sources, confidence, notes }

Condition = { all: Condition[] } | { any: Condition[] } | { not: Condition }
          | { type: "date_between", from, to } | { type: "owns_province", khanateId, provinceId }
          | { type: "at_war", a, b } | { type: "is_ruler", characterId }
          | { type: "relation_at_least", khanateId, powerId, value } | { type: "chance", pct }

EventEffect = { type: "add_treasury", khanateId: "self"|id, amount }
            | { type: "transfer_province", provinceId, toKhanateId }
            | { type: "declare_war", attackerId, defenderId }
            | { type: "set_vassal", vassalId, overlordId }
            | { type: "change_relation", khanateId, powerId, delta }
            | { type: "kill_character", characterId } | { type: "trigger_event", eventId, delayMonths? }
```
Effekt/şərt parametrləri yalnız id və rəqəmdir. Filtr dili yoxdur, `"self"` yeganə xüsusi açardır.

### Yükləmə zamanı validasiya (asılılıqsız)

`src/core/data/validate.ts` (≤300 sətir, lazım olsa növə görə bölünür):
1. **Kiçik guard kitabxanası** (öz yazdığımız): `isStr`, `isInt(min,max)`, `isOneOf(values)`, `isArrayOf(guard)`, `isDate`, `isId`. Hər guard `path` (məs. `events[12].choices[0].effects[1].amount`) ilə `ValidationIssue` əlavə edir, exception atmır.
2. **Qat A (forma, hər fayl ayrıca)**: hər qeyd üçün `validateProvince(raw, path, issues): raw is Province`. Məcburi sahə yoxdursa **error**, naməlum sahə varsa **warning**, `sources:[]` + `confidence≠low` → **error**, `_en` boşdursa **warning**, rəng formatı və unikallığı.
3. **Qat B (çarpaz istinad, hamısı yükləndikdən sonra)**: id registry (`Map<kind, Set<id>>`). Sonra hər `*Id`/`*Ids` sahəsi və effekt/şərt içindəki id-lər yoxlanır. Union-a görə hər `type` üçün hansı sahənin hansı növə istinad etdiyi bir cədvəldə saxlanılır (`refFields: Record<EffectType, [field, kind][]>`). Həmçinin: dövri asılılıq (`fatherId` dövrü), hadisə `defaultChoiceId`-nin `choices` içində olması, `trigger.from ≤ to`, `born < died`, paytaxt öz xanlığına məxsusdurmu.
4. **Dev/test rejimi**: Vitest testi bütün `data/*.json`-u yükləyir və **sıfır error** gözləyir (warning-lər çap olunur). Production-da error olarsa oyun başlamır və siyahını göstərir. Validator `src/core`-dadır, saf funksiyadır və DOM-a toxunmur.

```
loadData(rawFiles):
    issues = []
    recs = { for kind in KINDS: rawFiles[kind].filter(r => validate[kind](r, path, issues)) }
    registry = buildRegistry(recs, issues)        // təkrar id => error
    checkRefs(recs, registry, issues)             // Qat B
    return { data: freeze(recs), issues }
```

---

## Qəbul edilmiş qərarlar (2026-12-13, layihə sahibi)

Əvvəl "Açıq suallar" idi; hamısı cavablandırılıb.

1. **`neighbors` — avtomatik.** Data-da əl ilə yazılmır; build vaxtı `provinces.png`-dən çıxarılır (OpenFront hesabatındakı build-time pipeline ilə birlikdə).
2. **Böyük güclər — `khanates.json`-da**, `kind: "great_power"` sahəsi ilə. Ayrıca `powers.json` yoxdur.
3. **Tarixdən kənara çıxma — yalnız `conditions` ilə.** Şərt ödənmirsə hadisə sadəcə aktivləşmir; alternativ hadisə versiyaları MVP-də yoxdur.
4. **`sources[].ref` — avtomatik yoxlanır.** Maşınla oxunan `data/sources.json` yaradılır; validator hər `ref`-in orada olmasını tələb edir. `docs/sources.md` insan üçün izah sənədi olaraq qalır.
5. **Ssenari — yalnız 1747.** Base + overlay modeli M2-də qurulmur.
