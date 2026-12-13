import { describe, expect, it } from 'vitest';
import adjacency from '../../../data/adjacency.json';
import khanates from '../../../data/khanates.json';
import labels from '../../../data/province-labels.json';
import provinces from '../../../data/provinces.json';
import sources from '../../../data/sources.json';
import { loadData } from './load';

// The real data files must always load without errors (warnings are printed).
describe('data/*.json', () => {
  const { data, issues } = loadData({ provinces, khanates, sources, adjacency });

  it('loads with zero errors', () => {
    for (const w of issues.filter((i) => i.severity === 'warning')) console.warn(`${w.path}: ${w.message}`);
    expect(issues.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('generated map files match provinces.json order (otherwise run npm run build:map)', () => {
    expect(labels.provinces.map((l) => l.id)).toEqual(data.provinces.map((p) => p.id));
  });
});
