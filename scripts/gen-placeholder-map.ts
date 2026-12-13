// Generates a FAKE test map for M1 (run: npm run map:placeholder).
//
// Writes assets/map/provinces.png, data/provinces.json and data/khanates.json
// with obviously invented "test_" provinces and khanates. Nothing here is
// historical; M2 replaces it with sourced data. To avoid destroying real data,
// the script refuses to run if those JSON files contain any non-"test_" id.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const root = new URL('../', import.meta.url);
const path = (rel: string): URL => new URL(rel, root);

const W = 800;
const H = 600;
const NOTE = 'M1 test datası (scripts/gen-placeholder-map.ts). Tarixi deyil; M2-də əvəz olunacaq.';

interface TestKhanate { readonly key: string; readonly color: string }
interface TestProvince { readonly key: string; readonly owner: string | null; readonly color: string; readonly x: number; readonly y: number }

const KHANATES: readonly TestKhanate[] = [
  { key: 'a', color: '#b5523b' },
  { key: 'b', color: '#3f7a5a' },
  { key: 'c', color: '#c9a227' },
];

// Map colours are lookup keys only (never shown); display colours come from khanates.
const PROVINCES: readonly TestProvince[] = [
  { key: 'a1', owner: 'a', color: '#e6194b', x: 170, y: 210 },
  { key: 'a2', owner: 'a', color: '#3cb44b', x: 300, y: 150 },
  { key: 'a3', owner: 'a', color: '#ffe119', x: 220, y: 340 },
  { key: 'b1', owner: 'b', color: '#4363d8', x: 460, y: 150 },
  { key: 'b2', owner: 'b', color: '#f58231', x: 610, y: 210 },
  { key: 'b3', owner: 'b', color: '#911eb4', x: 500, y: 300 },
  { key: 'c1', owner: 'c', color: '#46f0f0', x: 330, y: 440 },
  { key: 'c2', owner: 'c', color: '#f032e6', x: 490, y: 450 },
  { key: 'n1', owner: null, color: '#bcf60c', x: 650, y: 390 },
];

function assertOnlyTestData(rel: string): void {
  if (!existsSync(path(rel))) return;
  const raw: unknown = JSON.parse(readFileSync(path(rel), 'utf8'));
  const ids = Array.isArray(raw) ? raw.map((r: unknown) => (r as { id?: unknown }).id) : [];
  const real = ids.filter((id) => typeof id !== 'string' || !id.startsWith('test_'));
  if (real.length > 0) {
    throw new Error(`${rel} contains non-test records (${real.slice(0, 3).join(', ')}); refusing to overwrite.`);
  }
}

/** Wobbly ellipse so the test map does not look like a rectangle. */
function onLand(x: number, y: number): boolean {
  const dx = (x - W / 2) / 360;
  const dy = (y - H / 2) / 260;
  const theta = Math.atan2(dy, dx);
  const r = 1 + 0.06 * Math.sin(5 * theta) + 0.04 * Math.sin(9 * theta + 1);
  return dx * dx + dy * dy <= r * r;
}

function nearestProvince(x: number, y: number): TestProvince {
  let best = PROVINCES[0]!;
  let bestD = Infinity;
  for (const p of PROVINCES) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function drawPng(): Buffer {
  const png = new PNG({ width: W, height: H });
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (!onLand(x, y)) continue; // stays transparent = off-map
      const rgb = Number.parseInt(nearestProvince(x, y).color.slice(1), 16);
      png.data[o] = (rgb >> 16) & 0xff;
      png.data[o + 1] = (rgb >> 8) & 0xff;
      png.data[o + 2] = rgb & 0xff;
      png.data[o + 3] = 255;
    }
  }
  return PNG.sync.write(png);
}

const testRecord = (id: string, label: { readonly az: string; readonly en: string }) => ({
  id,
  name_az: `Test ${label.az}`,
  name_en: `Test ${label.en}`,
  sources: [] as const,
  confidence: 'low' as const,
  notes: NOTE,
});

function main(): void {
  assertOnlyTestData('data/provinces.json');
  assertOnlyTestData('data/khanates.json');

  const khanates = KHANATES.map((k) => {
    const up = k.key.toUpperCase();
    return {
      ...testRecord(`test_khanate_${k.key}`, { az: `xanlığı ${up}`, en: `Khanate ${up}` }),
      color: k.color,
      kind: 'khanate',
    };
  });
  const provinces = PROVINCES.map((p) => {
    const up = p.key.toUpperCase();
    return {
      ...testRecord(`test_${p.key}`, { az: `əyaləti ${up}`, en: `province ${up}` }),
      color: p.color,
      ownerId1747: p.owner === null ? null : `test_khanate_${p.owner}`,
    };
  });

  mkdirSync(path('assets/map/'), { recursive: true });
  writeFileSync(path('assets/map/provinces.png'), drawPng());
  writeFileSync(path('data/khanates.json'), `${JSON.stringify(khanates, null, 2)}\n`);
  writeFileSync(path('data/provinces.json'), `${JSON.stringify(provinces, null, 2)}\n`);
  console.log(`gen-placeholder-map: ${provinces.length} test provinces, ${khanates.length} test khanates written.`);
}

main();
