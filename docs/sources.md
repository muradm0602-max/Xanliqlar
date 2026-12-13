# Mənbələr

Layihədə istifadə olunan tarixi mənbələrin tam siyahısı. `data/*.json` fayllarındakı `sources[].ref` dəyərləri bu siyahıdakı qısa adlara uyğun olmalıdır.

**Maşınla oxunan siyahı: `data/sources.json`** (`{ ref, citation, url?, notes? }`). Validator (`src/core/data/load.ts`) hər `sources[].ref`-in orada olmasını tələb edir; olmayan `ref` → xəta, `npm test` keçmir. Yeni mənbə əlavə edəndə həm `data/sources.json`-a, həm aşağıdakı cədvələ yaz.

> Qeyd: hazırkı `test_*` əyalət və xanlıqları (M1) tarixi deyil, mənbəsizdir (`confidence: "low"`); M2-də əvəz olunacaq.

## Siyahı

| Qısa ad (`ref`) | Tam biblioqrafik təsvir |
|---|---|

## TODO

Mənbəsi tapılmayan faktlar (`"sources": []`, `"confidence": "low"`) burada qeyd olunur.
