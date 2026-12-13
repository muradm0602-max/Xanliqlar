// UI strings (CLAUDE.md §4.5). Data texts live in data/*.json as _az/_en fields.

export type Lang = 'az' | 'en';

const STRINGS = {
  'hud.nextTurn': { az: 'Növbəti ay', en: 'Next month' },
  'hud.turn': { az: 'növbə', en: 'turn' },
  'panel.owner': { az: 'Sahibi', en: 'Owner' },
  'panel.unowned': { az: 'Sahibsiz', en: 'Unowned' },
  'panel.confidence': { az: 'Etibarlılıq', en: 'Confidence' },
  'panel.sources': { az: 'Mənbələr', en: 'Sources' },
  'panel.noSources': { az: 'Mənbə göstərilməyib', en: 'No sources given' },
  'panel.notes': { az: 'Qeyd', en: 'Note' },
  'panel.close': { az: 'Bağla', en: 'Close' },
  'confidence.high': { az: 'yüksək', en: 'high' },
  'confidence.medium': { az: 'orta', en: 'medium' },
  'confidence.low': { az: 'aşağı', en: 'low' },
  'errors.title': { az: 'Data xətaları — oyun başlaya bilmir', en: 'Data errors — the game cannot start' },
  'errors.load': { az: 'Xəritə yüklənə bilmədi', en: 'The map could not be loaded' },
} as const satisfies Record<string, Record<Lang, string>>;

export type StringKey = keyof typeof STRINGS;

const MONTHS: Record<Lang, readonly string[]> = {
  az: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

let lang: Lang = 'az';

export function setLang(next: Lang): void {
  lang = next;
}

export function t(key: StringKey): string {
  return STRINGS[key][lang];
}

export function monthName(month: number): string {
  return MONTHS[lang][month - 1] ?? '?';
}

/** Display name of a data record; English falls back to Azerbaijani when empty. */
export function localName(rec: { readonly name_az: string; readonly name_en: string }): string {
  return lang === 'en' && rec.name_en !== '' ? rec.name_en : rec.name_az;
}
