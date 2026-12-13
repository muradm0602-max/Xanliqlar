# REA-SETUP.md — REA (morluto/rea) + Claude Code quraşdırması

REA (Reverse Engineer Anything) — github.com/morluto/rea. Bu, agentə proqram təminatını (tətbiq davranışından native binary-lərə qədər) analiz etməyə imkan verən MCP server və CLI-dır. Tapıntıları sübutla qaytarır.

L0–L2 səviyyələri (wiki, açıq kod, data faylları) üçün REA lazım deyil. REA L3 (JS/brauzer oyunları, vebsaytlar) və L4 (binary) üçündür.

---

## 1. Tələblər

| Alət | Versiya / qeyd |
|---|---|
| Node.js | 22.x (≥22.23.4), 24.x (≥24.22.1) və ya 26.12.1+ — `node -v` ilə yoxla |
| Claude Code | `npm install -g @anthropic-ai/claude-code` |
| Ghidra + JDK 21 | Yalnız binary (L4) üçün. Pulsuzdur. (Hopper/IDA da işləyir, amma pulludur) |
| Chrome-ailəsi brauzer | Vebsayt analizi üçün |
| Linux | `ps` (procps) PATH-da olmalıdır |

JS/Electron və vebsayt analizi üçün Ghidra lazım deyil.

---

## 2. REA quraşdır

```bash
npx rea-agents setup
```

- Siyahıdan **Claude Code**-u seç.
- Təklif olunan dəyişikliklərə bax və təsdiqlə (REA MCP serverini və iş axını təlimatlarını əlavə edir, köhnə konfiqurasiyanın backup-ını götürür).
- Claude Code-u yenidən başlat.

Yoxla:
```bash
claude mcp list      # "rea" görünməlidir
```

İstəsən CLI-ı qlobal qur:
```bash
npm install --global rea-agents
rea --help
```

---

## 3. Ghidra (yalnız binary analiz üçün)

1. JDK 21 qur, `java -version` ilə yoxla.
2. Ghidra-nı endir və aç (github.com/NationalSecurityAgency/ghidra/releases).
3. REA Ghidra-nı provider kimi özü istifadə edir. Böyük binary-lərdə başlanğıc gecikirsə:
   ```bash
   export REA_GHIDRA_STARTUP_TIMEOUT_MS=300000
   ```

---

## 4. İşə salmaq

```bash
cd xanliqlar
claude
```

Nümunə tapşırıqlar:
```text
rea-analyst agentindən istifadə et: OpenFront-un əyalət sərhədlərini necə render etdiyini araşdır (L1).
rea-analyst: https://<brauzer-oyunu> saytında ərazi genişlənməsi necə hesablanır, sübutla göstər (L3).
```

Agent əvvəlcə ən ucuz səviyyəni (wiki, açıq kod) yoxlayır, REA-ya yalnız lazım olanda keçir.

---

## 5. Yeniləmə

```bash
npx rea-agents@latest setup    # npx ilə qurmusansa
rea update                     # qlobal CLI qurmusansa
```

---

## 6. Hüquqi qeyd

- Yalnız qanuni sahib olduğun nüsxələri analiz et. Proprietar oyunların EULA-sı reverse engineering-i məhdudlaşdıra bilər.
- DRM, anti-cheat, onlayn serverlər REA-nın əhatəsindən kənardır.
- Analiz lokal işləyir, amma alət nəticələri modelə göndərilir.
- Nəticə **ideya və düstur**dur; kod və asset oyunumuza köçürülmür.
