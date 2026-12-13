// Loads raw JSON into typed GameData: Layer A (record shape) then
// Layer B (cross-references between files). Pure; never throws.

import { isObject, report, type ValidationIssue } from './guards';
import { validateArray, validateKhanate, validateProvince, validateSourceEntry } from './records';
import type { Adjacency, BaseRecord, GameData, RawGameData } from './types';

export interface LoadResult {
  readonly data: GameData;
  readonly issues: readonly ValidationIssue[];
}

export function hasErrors(issues: readonly ValidationIssue[]): boolean {
  return issues.some((i) => i.severity === 'error');
}

function checkUniqueIds(records: readonly BaseRecord[], file: string, issues: ValidationIssue[]): Set<string> {
  const ids = new Set<string>();
  records.forEach((r) => {
    if (ids.has(r.id)) report(issues, 'error', `${file}:${r.id}`, 'duplicate id');
    ids.add(r.id);
  });
  return ids;
}

function checkUniqueColors(records: readonly { id: string; color: string }[], file: string, severity: 'error' | 'warning', issues: ValidationIssue[]): void {
  const seen = new Map<string, string>();
  for (const r of records) {
    const key = r.color.toLowerCase();
    const other = seen.get(key);
    if (other !== undefined) report(issues, severity, `${file}:${r.id}.color`, `same color as ${other}`);
    else seen.set(key, r.id);
  }
}

function checkSourceRefs(records: readonly BaseRecord[], file: string, refs: ReadonlySet<string>, issues: ValidationIssue[]): void {
  for (const r of records) {
    r.sources.forEach((s, i) => {
      if (!refs.has(s.ref)) {
        report(issues, 'error', `${file}:${r.id}.sources[${i}].ref`, `"${s.ref}" is not listed in data/sources.json`);
      }
    });
  }
}

function readAdjacency(raw: unknown, provinceIds: ReadonlySet<string>, issues: ValidationIssue[]): Adjacency {
  const file = 'adjacency.json';
  if (!isObject(raw)) {
    report(issues, 'error', file, 'expected an object (run npm run build:map)');
    return {};
  }
  const out: Record<string, readonly string[]> = {};
  for (const [id, list] of Object.entries(raw)) {
    if (!provinceIds.has(id)) report(issues, 'error', `${file}:${id}`, 'unknown province (run npm run build:map)');
    if (!Array.isArray(list) || !list.every((n): n is string => typeof n === 'string')) {
      report(issues, 'error', `${file}:${id}`, 'expected an array of province ids');
      continue;
    }
    out[id] = list;
  }
  for (const [id, list] of Object.entries(out)) {
    for (const n of list) {
      if (!provinceIds.has(n)) report(issues, 'error', `${file}:${id}`, `unknown neighbour "${n}"`);
      else if (!out[n]?.includes(id)) report(issues, 'error', `${file}:${id}`, `"${n}" does not list "${id}" back`);
    }
  }
  for (const id of provinceIds) {
    if (out[id] === undefined) report(issues, 'error', `${file}:${id}`, 'province missing (run npm run build:map)');
  }
  return out;
}

export function loadData(raw: RawGameData): LoadResult {
  const issues: ValidationIssue[] = [];

  // Layer A
  const provinces = validateArray(raw.provinces, 'provinces.json', issues, validateProvince);
  const khanates = validateArray(raw.khanates, 'khanates.json', issues, validateKhanate);
  const sources = validateArray(raw.sources, 'sources.json', issues, validateSourceEntry);

  // Layer B
  const provinceIds = checkUniqueIds(provinces, 'provinces.json', issues);
  const khanateIds = checkUniqueIds(khanates, 'khanates.json', issues);
  checkUniqueColors(provinces, 'provinces.json', 'error', issues);
  checkUniqueColors(khanates, 'khanates.json', 'warning', issues);

  const refs = new Set<string>();
  for (const s of sources) {
    if (refs.has(s.ref)) report(issues, 'error', `sources.json:${s.ref}`, 'duplicate ref');
    refs.add(s.ref);
  }
  checkSourceRefs(provinces, 'provinces.json', refs, issues);
  checkSourceRefs(khanates, 'khanates.json', refs, issues);

  for (const p of provinces) {
    if (p.ownerId1747 !== null && !khanateIds.has(p.ownerId1747)) {
      report(issues, 'error', `provinces.json:${p.id}.ownerId1747`, `unknown khanate "${p.ownerId1747}"`);
    }
  }

  const adjacency = readAdjacency(raw.adjacency, provinceIds, issues);
  return { data: { provinces, khanates, sources, adjacency }, issues };
}
