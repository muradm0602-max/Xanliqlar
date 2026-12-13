import { describe, expect, it } from 'vitest';
import { hasErrors, loadData } from './load';
import type { RawGameData } from './types';

const province = (id: string, color: string, ownerId1747: string | null, extra: object = {}): object => ({
  id, name_az: `Ə ${id}`, name_en: `P ${id}`, sources: [], confidence: 'low', color, ownerId1747, ...extra,
});
const khanate = (id: string): object => ({
  id, name_az: `X ${id}`, name_en: `K ${id}`, sources: [], confidence: 'low', color: '#aa0000', kind: 'khanate',
});

function base(overrides: Partial<RawGameData> = {}): RawGameData {
  return {
    provinces: [province('p1', '#000001', 'k1'), province('p2', '#000002', null)],
    khanates: [khanate('k1')],
    sources: [{ ref: 'Bournoutian 2021', citation: 'G. Bournoutian, test citation.' }],
    adjacency: { p1: ['p2'], p2: ['p1'] },
    ...overrides,
  };
}

const messages = (raw: RawGameData): string[] =>
  loadData(raw).issues.map((i) => `${i.severity} ${i.path}: ${i.message}`);

describe('loadData', () => {
  it('accepts valid data without issues', () => {
    const { data, issues } = loadData(base());
    expect(issues).toEqual([]);
    expect(data.provinces.map((p) => p.id)).toEqual(['p1', 'p2']);
  });

  it('reports missing required fields and drops the record', () => {
    const { data, issues } = loadData(base({ provinces: [{ id: 'p1', color: '#000001' }] }));
    expect(hasErrors(issues)).toBe(true);
    expect(data.provinces).toEqual([]);
    expect(messages(base({ provinces: [{ id: 'p1', color: '#000001' }] }))).toContain(
      'error provinces.json[0].name_az: missing required field',
    );
  });

  it('requires confidence "low" when there are no sources', () => {
    const raw = base({ provinces: [province('p1', '#000001', 'k1', { confidence: 'high' }), province('p2', '#000002', null)] });
    expect(messages(raw)).toContain(
      'error provinces.json[0].confidence: records without sources must have confidence "low" (CLAUDE.md §4.4)',
    );
  });

  it('warns about unknown fields and empty English names', () => {
    const raw = base({ provinces: [province('p1', '#000001', 'k1', { colour: 'x', name_en: '' }), province('p2', '#000002', null)] });
    const { issues } = loadData(raw);
    expect(hasErrors(issues)).toBe(false);
    expect(issues.map((i) => i.path)).toEqual(['provinces.json[0].colour', 'provinces.json[0].name_en']);
  });

  it('rejects non-ASCII ids', () => {
    expect(messages(base({ khanates: [{ ...(khanate('k1') as Record<string, unknown>), id: 'şəki' }] }))[0]).toMatch(
      /^error khanates\.json\[0\]\.id: expected lowercase ASCII id/,
    );
  });

  it('checks cross-references: owners, source refs, duplicates', () => {
    const raw = base({
      provinces: [
        province('p1', '#000001', 'nope', { sources: [{ ref: 'Unknown 1900' }], confidence: 'medium' }),
        province('p2', '#000001', null),
        province('p2', '#000003', null),
      ],
    });
    expect(messages(raw)).toEqual(expect.arrayContaining([
      'error provinces.json:p2: duplicate id',
      'error provinces.json:p2.color: same color as p1',
      'error provinces.json:p1.sources[0].ref: "Unknown 1900" is not listed in data/sources.json',
      'error provinces.json:p1.ownerId1747: unknown khanate "nope"',
    ]));
  });

  it('accepts a source ref listed in sources.json', () => {
    const raw = base({
      provinces: [
        province('p1', '#000001', 'k1', { sources: [{ ref: 'Bournoutian 2021', page: 260 }], confidence: 'medium' }),
        province('p2', '#000002', null),
      ],
    });
    expect(loadData(raw).issues).toEqual([]);
  });

  it('requires symmetric adjacency covering every province', () => {
    expect(messages(base({ adjacency: { p1: ['p2'], p2: [] } }))).toEqual([
      'error adjacency.json:p1: "p2" does not list "p1" back',
    ]);
    expect(messages(base({ adjacency: { p1: [] } }))).toEqual([
      'error adjacency.json:p2: province missing (run npm run build:map)',
    ]);
  });
});
