// Builds assets/map/provinces.png from open geodata + province seed points
// (run: npm run map:provinces, which then runs build-map).
//
// Inputs:  assets/geo/land.json, lakes.json, ohm.json   (npm run geo:fetch)
//          assets/geo/province-seeds.json               (settlement points per province)
//          data/provinces.json                          (id + colour key)
// Output:  assets/map/provinces.png   (or --out <file>)
//
// Land = NE land minus NE lakes. Inside an OHM khanate polygon only the seeds of
// provinces assigned to it (ohmRegion) compete; elsewhere only free seeds do.

import { readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { PNG } from 'pngjs';
import { parseHexColor, type MapIssue } from '../map/indexing.ts';
import { readProvinceColors } from '../map/provinceColors.ts';
import { partition, regionsWithoutSeeds, type SeedPoint } from './partition.ts';
import { fillRings, insideRings } from './polygons.ts';
import { FRAME, makeProjection, projectRings, type Ring } from './projection.ts';

const root = new URL('../../', import.meta.url);
const path = (rel: string): URL => (isAbsolute(rel) ? pathToFileURL(rel) : new URL(rel, root));

interface SeedFile {
  provinces: { id: string; ohmRegion?: string; seeds: { name: string; wikidata?: string; lon: number; lat: number }[] }[];
}
interface RingFile { rings: Ring[] }
interface OhmFile { regions: { ohmId: string; name: string; rings: Ring[] }[] }

const readJson = <T>(rel: string): T => JSON.parse(readFileSync(path(rel), 'utf8')) as T;

function main(): void {
  const { values } = parseArgs({
    options: {
      seeds: { type: 'string', default: 'assets/geo/province-seeds.json' },
      out: { type: 'string', default: 'assets/map/provinces.png' },
    },
  });
  const proj = makeProjection(FRAME);
  const { width, height } = proj;
  const issues: MapIssue[] = [];
  const err = (message: string): void => void issues.push({ severity: 'error', message });
  const warn = (message: string): void => void issues.push({ severity: 'warning', message });

  const provinces = readProvinceColors(path('data/provinces.json'));
  const land = readJson<RingFile>('assets/geo/land.json');
  const lakes = readJson<RingFile>('assets/geo/lakes.json');
  const ohm = readJson<OhmFile>('assets/geo/ohm.json');
  const seedFile = readJson<SeedFile>(values.seeds);

  // Land mask: land minus lakes.
  const landMask = fillRings(projectRings(land.rings, proj), width, height);
  const lakeMask = fillRings(projectRings(lakes.rings, proj), width, height);
  for (let p = 0; p < landMask.length; p++) if (lakeMask[p]) landMask[p] = 0;

  // Fixed regions from OpenHistoricalMap.
  const regionMask = new Uint8Array(width * height);
  const regionIndex = new Map<string, number>();
  ohm.regions.forEach((r, i) => {
    regionIndex.set(r.ohmId, i + 1);
    const m = fillRings(projectRings(r.rings, proj), width, height);
    for (let p = 0; p < m.length; p++) if (m[p]) regionMask[p] = i + 1;
  });

  // Seeds.
  const indexOf = new Map(provinces.map((p, i) => [p.id, i + 1]));
  const seen = new Set<string>();
  const seeds: SeedPoint[] = [];
  for (const entry of seedFile.provinces) {
    const province = indexOf.get(entry.id);
    if (province === undefined) {
      err(`seeds: unknown province "${entry.id}"`);
      continue;
    }
    if (seen.has(entry.id)) err(`seeds: "${entry.id}" listed twice`);
    seen.add(entry.id);
    const region = entry.ohmRegion === undefined ? 0 : (regionIndex.get(entry.ohmRegion) ?? -1);
    if (region < 0) {
      err(`seeds: ${entry.id}: unknown ohmRegion "${entry.ohmRegion}"`);
      continue;
    }
    if (entry.seeds.length === 0) err(`seeds: ${entry.id}: no seed points`);
    for (const s of entry.seeds) {
      const [x, y] = proj.project([s.lon, s.lat]);
      if (x < 0 || y < 0 || x >= width || y >= height) {
        err(`seeds: ${entry.id}/${s.name}: (${s.lon}, ${s.lat}) is outside the map frame`);
        continue;
      }
      const p = Math.floor(y) * width + Math.floor(x);
      if (!landMask[p]) warn(`seeds: ${entry.id}/${s.name}: point is on water`);
      if (region > 0 && !insideRings([s.lon, s.lat], ohm.regions[region - 1]!.rings)) {
        warn(`seeds: ${entry.id}/${s.name}: point lies outside ${entry.ohmRegion}`);
      }
      seeds.push({ x, y, province, region });
    }
  }
  for (const p of provinces) if (!seen.has(p.id)) err(`seeds: province "${p.id}" has no entry`);

  const input = { width, height, land: landMask, region: regionMask, seeds };
  for (const r of regionsWithoutSeeds(input, ohm.regions.length)) {
    warn(`region ${ohm.regions[r - 1]!.ohmId} (${ohm.regions[r - 1]!.name}) has no provinces; free seeds will fill it`);
  }

  for (const i of issues) console[i.severity === 'error' ? 'error' : 'warn'](`${i.severity}: ${i.message}`);
  if (issues.some((i) => i.severity === 'error')) {
    console.error('build-provinces-png: errors; nothing written.');
    process.exitCode = 1;
    return;
  }

  const ids = partition(input);
  const png = new PNG({ width, height });
  for (let p = 0; p < ids.length; p++) {
    const id = ids[p]!;
    if (id === 0) continue;
    const rgb = parseHexColor(provinces[id - 1]!.color) ?? 0;
    const o = p * 4;
    png.data[o] = (rgb >> 16) & 0xff;
    png.data[o + 1] = (rgb >> 8) & 0xff;
    png.data[o + 2] = rgb & 0xff;
    png.data[o + 3] = 255;
  }
  writeFileSync(path(values.out), PNG.sync.write(png));
  console.log(`build-provinces-png: ${provinces.length} provinces, ${seeds.length} seeds, ${width}×${height} px → ${values.out}`);
}

main();
