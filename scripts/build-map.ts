// Build-time map pipeline (run: npm run build:map).
//
// Reads  public/map/provinces.png  (one unique RGB colour per province)
//        data/provinces.json       (id + color for each province)
// Writes data/adjacency.json        (province id → neighbour ids; the only map data core uses)
//        data/province-labels.json  (index, label anchor, bbox, pixel count; render only)
//        public/map/province-ids.png (8-bit grayscale; pixel value = province index, 0 = off-map)
//
// Any error aborts without writing outputs.

import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { indexPixels, type MapIssue, type ProvinceColorEntry } from './map/indexing.ts';
import { componentSizes, computeAdjacency, type IdGrid } from './map/topology.ts';
import { computeGeometry } from './map/geometry.ts';

const root = new URL('../', import.meta.url);
const path = (rel: string): URL => new URL(rel, root);

const SOURCE_PNG = 'public/map/provinces.png';
const PROVINCES_JSON = 'data/provinces.json';
const OUT_IDS_PNG = 'public/map/province-ids.png';
const OUT_ADJACENCY = 'data/adjacency.json';
const OUT_LABELS = 'data/province-labels.json';

const MIN_FRAGMENT_PIXELS = 64; // smaller detached pieces are drawing mistakes
const MIN_PROVINCE_PIXELS = 400; // smaller provinces are hard to click

function readProvinceColors(): ProvinceColorEntry[] {
  const raw: unknown = JSON.parse(readFileSync(path(PROVINCES_JSON), 'utf8'));
  if (!Array.isArray(raw)) throw new Error(`${PROVINCES_JSON}: expected an array`);
  return raw.map((r: unknown, i) => {
    if (typeof r !== 'object' || r === null) throw new Error(`${PROVINCES_JSON}[${i}]: expected an object`);
    const { id, color } = r as { id?: unknown; color?: unknown };
    if (typeof id !== 'string' || typeof color !== 'string') {
      throw new Error(`${PROVINCES_JSON}[${i}]: "id" and "color" must be strings`);
    }
    return { id, color };
  });
}

function checkPieces(grid: IdGrid, provinces: readonly ProvinceColorEntry[], issues: MapIssue[]): void {
  const pieces = componentSizes(grid, provinces.length);
  provinces.forEach((p, i) => {
    const sizes = pieces[i + 1] ?? [];
    if (sizes.length === 0) {
      issues.push({ severity: 'error', message: `${p.id}: color ${p.color} not found on the map` });
      return;
    }
    if ((sizes[0] ?? 0) < MIN_PROVINCE_PIXELS) {
      issues.push({ severity: 'warning', message: `${p.id}: only ${sizes[0]} px, hard to click` });
    }
    for (const size of sizes.slice(1)) {
      issues.push(
        size < MIN_FRAGMENT_PIXELS
          ? { severity: 'error', message: `${p.id}: stray fragment of ${size} px` }
          : { severity: 'warning', message: `${p.id}: detached piece of ${size} px (exclave/island?)` },
      );
    }
  });
}

function writeIdsPng(grid: IdGrid): void {
  const png = new PNG({ width: grid.width, height: grid.height, colorType: 0 });
  for (let p = 0; p < grid.ids.length; p++) {
    const v = grid.ids[p]!;
    const o = p * 4;
    png.data[o] = v;
    png.data[o + 1] = v;
    png.data[o + 2] = v;
    png.data[o + 3] = 255;
  }
  const buffer = PNG.sync.write(png, { colorType: 0 });
  // Round-trip check: the browser will read the red channel as the index.
  const back = PNG.sync.read(buffer);
  for (let p = 0; p < grid.ids.length; p++) {
    if (back.data[p * 4] !== grid.ids[p]) throw new Error(`${OUT_IDS_PNG}: round-trip mismatch at pixel ${p}`);
  }
  writeFileSync(path(OUT_IDS_PNG), buffer);
}

function writeJson(rel: string, value: unknown): void {
  writeFileSync(path(rel), `${JSON.stringify(value, null, 2)}\n`);
}

function main(): void {
  const provinces = readProvinceColors();
  const png = PNG.sync.read(readFileSync(path(SOURCE_PNG)));
  const { ids, issues } = indexPixels(png, provinces);
  const grid: IdGrid = { width: png.width, height: png.height, ids };

  if (ids.length > 0) checkPieces(grid, provinces, issues);

  for (const i of issues) console[i.severity === 'error' ? 'error' : 'warn'](`${i.severity}: ${i.message}`);
  const errors = issues.filter((i) => i.severity === 'error').length;
  if (errors > 0) {
    console.error(`build-map: ${errors} error(s); nothing written.`);
    process.exitCode = 1;
    return;
  }

  const neighbours = computeAdjacency(grid, provinces.length);
  const adjacency: Record<string, string[]> = {};
  provinces.forEach((p, i) => {
    adjacency[p.id] = (neighbours[i + 1] ?? []).map((n) => provinces[n - 1]!.id).sort();
  });

  const geometry = computeGeometry(grid, provinces.length);
  const labels = {
    width: grid.width,
    height: grid.height,
    provinces: provinces.map((p, i) => {
      const g = geometry[i + 1]!;
      return { id: p.id, index: i + 1, x: g.label[0], y: g.label[1], bbox: g.bbox, pixels: g.pixels };
    }),
  };

  writeIdsPng(grid);
  writeJson(OUT_ADJACENCY, adjacency);
  writeJson(OUT_LABELS, labels);
  console.log(
    `build-map: ${provinces.length} provinces, ${grid.width}×${grid.height} px → ` +
      `${OUT_IDS_PNG}, ${OUT_ADJACENCY}, ${OUT_LABELS}`,
  );
}

main();
