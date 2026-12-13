// Layer A validation: the shape of each record, file by file.

import {
  isArrayOf, isHexColor, isId, isNonEmptyString, isObject, isOneOf, isString, opt, orNull,
  report, req, warnUnknownKeys, type Guard, type ValidationIssue,
} from './guards';
import {
  CONFIDENCE_LEVELS, KHANATE_KINDS, type BaseRecord, type Khanate, type Province,
  type SourceEntry, type SourceRef,
} from './types';

const BASE_KEYS = ['id', 'name_az', 'name_en', 'sources', 'confidence', 'notes'] as const;
const PROVINCE_KEYS = [...BASE_KEYS, 'color', 'ownerId1747'];
const KHANATE_KEYS = [...BASE_KEYS, 'color', 'kind'];
const SOURCE_ENTRY_KEYS = ['ref', 'citation', 'url', 'notes'];

const isSourceRef: Guard<SourceRef> = (v): v is SourceRef =>
  isObject(v) &&
  isNonEmptyString(v['ref']) &&
  (v['page'] === undefined || typeof v['page'] === 'number' || typeof v['page'] === 'string') &&
  (v['url'] === undefined || typeof v['url'] === 'string');

function readBase(raw: Record<string, unknown>, path: string, issues: ValidationIssue[]): BaseRecord | undefined {
  const id = req(raw, 'id', path, issues, isId, 'lowercase ASCII id (^[a-z][a-z0-9_]*$)');
  const name_az = req(raw, 'name_az', path, issues, isNonEmptyString, 'non-empty string');
  const name_en = req(raw, 'name_en', path, issues, isString, 'string');
  const sources = req(raw, 'sources', path, issues, isArrayOf(isSourceRef), 'array of { ref, page?, url? }');
  const confidence = req(raw, 'confidence', path, issues, isOneOf(CONFIDENCE_LEVELS), '"high" | "medium" | "low"');
  const notes = opt(raw, 'notes', path, issues, isString, 'string');

  if (name_en === '') report(issues, 'warning', `${path}.name_en`, 'empty English name (falls back to name_az)');
  if (sources?.length === 0 && confidence !== undefined && confidence !== 'low') {
    report(issues, 'error', `${path}.confidence`, 'records without sources must have confidence "low" (CLAUDE.md §4.4)');
  }
  if (id === undefined || name_az === undefined || name_en === undefined || sources === undefined || confidence === undefined) {
    return undefined;
  }
  return { id, name_az, name_en, sources, confidence, ...(notes === undefined ? {} : { notes }) };
}

export function validateProvince(raw: unknown, path: string, issues: ValidationIssue[]): Province | undefined {
  if (!isObject(raw)) {
    report(issues, 'error', path, 'expected an object');
    return undefined;
  }
  warnUnknownKeys(raw, PROVINCE_KEYS, path, issues);
  const base = readBase(raw, path, issues);
  const color = req(raw, 'color', path, issues, isHexColor, '"#RRGGBB"');
  const ownerId1747 = req(raw, 'ownerId1747', path, issues, orNull(isId), 'khanate id or null');
  if (base === undefined || color === undefined || ownerId1747 === undefined) return undefined;
  return { ...base, color, ownerId1747 };
}

export function validateKhanate(raw: unknown, path: string, issues: ValidationIssue[]): Khanate | undefined {
  if (!isObject(raw)) {
    report(issues, 'error', path, 'expected an object');
    return undefined;
  }
  warnUnknownKeys(raw, KHANATE_KEYS, path, issues);
  const base = readBase(raw, path, issues);
  const color = req(raw, 'color', path, issues, isHexColor, '"#RRGGBB"');
  const kind = req(raw, 'kind', path, issues, isOneOf(KHANATE_KINDS), '"khanate" | "great_power"');
  if (base === undefined || color === undefined || kind === undefined) return undefined;
  return { ...base, color, kind };
}

export function validateSourceEntry(raw: unknown, path: string, issues: ValidationIssue[]): SourceEntry | undefined {
  if (!isObject(raw)) {
    report(issues, 'error', path, 'expected an object');
    return undefined;
  }
  warnUnknownKeys(raw, SOURCE_ENTRY_KEYS, path, issues);
  const ref = req(raw, 'ref', path, issues, isNonEmptyString, 'non-empty string');
  const citation = req(raw, 'citation', path, issues, isNonEmptyString, 'non-empty string');
  const url = opt(raw, 'url', path, issues, isString, 'string');
  const notes = opt(raw, 'notes', path, issues, isString, 'string');
  if (ref === undefined || citation === undefined) return undefined;
  return { ref, citation, ...(url === undefined ? {} : { url }), ...(notes === undefined ? {} : { notes }) };
}

/** Validates every element of a JSON array file; invalid records are dropped (and reported). */
export function validateArray<T>(
  raw: unknown, file: string, issues: ValidationIssue[],
  validate: (r: unknown, path: string, issues: ValidationIssue[]) => T | undefined,
): T[] {
  if (!Array.isArray(raw)) {
    report(issues, 'error', file, 'expected a JSON array');
    return [];
  }
  const out: T[] = [];
  raw.forEach((r: unknown, i) => {
    const rec = validate(r, `${file}[${i}]`, issues);
    if (rec !== undefined) out.push(rec);
  });
  return out;
}
