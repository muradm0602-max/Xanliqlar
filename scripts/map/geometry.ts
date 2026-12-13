// Per-province geometry: pixel count, bounding box and a label anchor.
// The label anchor is the pixel farthest from the province edge (chessboard
// distance transform, two passes), which keeps names inside odd shapes.

import type { IdGrid } from './topology.ts';

export interface ProvinceGeometry {
  readonly pixels: number;
  readonly bbox: readonly [number, number, number, number]; // x0, y0, x1, y1 (inclusive)
  readonly label: readonly [number, number];
}

const FAR = 0xffff;

/** Distance (in pixels) from each pixel to the nearest edge of its own province. */
export function edgeDistance(grid: IdGrid): Uint16Array {
  const { width: w, height: h, ids } = grid;
  const d = new Uint16Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const id = ids[i]!;
      const edge =
        id === 0 || x === 0 || y === 0 || x === w - 1 || y === h - 1 ||
        ids[i - 1] !== id || ids[i + 1] !== id || ids[i - w] !== id || ids[i + w] !== id;
      d[i] = edge ? 0 : FAR;
    }
  }

  const relax = (i: number, j: number): void => {
    if (ids[j] === ids[i] && d[j]! + 1 < d[i]!) d[i] = d[j]! + 1;
  };
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (d[i] === 0) continue;
      relax(i, i - 1);
      relax(i, i - w - 1);
      relax(i, i - w);
      relax(i, i - w + 1);
    }
  }
  for (let y = h - 2; y >= 1; y--) {
    for (let x = w - 2; x >= 1; x--) {
      const i = y * w + x;
      if (d[i] === 0) continue;
      relax(i, i + 1);
      relax(i, i + w + 1);
      relax(i, i + w);
      relax(i, i + w - 1);
    }
  }
  return d;
}

/** Geometry for indices 1..count; entry is null when a province has no pixels. */
export function computeGeometry(grid: IdGrid, count: number): (ProvinceGeometry | null)[] {
  const { width: w, height: h, ids } = grid;
  const dist = edgeDistance(grid);
  const pixels = new Int32Array(count + 1);
  const x0 = new Int32Array(count + 1).fill(w);
  const y0 = new Int32Array(count + 1).fill(h);
  const x1 = new Int32Array(count + 1).fill(-1);
  const y1 = new Int32Array(count + 1).fill(-1);
  const best = new Int32Array(count + 1).fill(-1);
  const bestIdx = new Int32Array(count + 1);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const id = ids[i]!;
      if (id === 0 || id > count) continue;
      pixels[id]!++;
      if (x < x0[id]!) x0[id] = x;
      if (y < y0[id]!) y0[id] = y;
      if (x > x1[id]!) x1[id] = x;
      if (y > y1[id]!) y1[id] = y;
      if (dist[i]! > best[id]!) {
        best[id] = dist[i]!;
        bestIdx[id] = i;
      }
    }
  }

  const out: (ProvinceGeometry | null)[] = [null];
  for (let id = 1; id <= count; id++) {
    if (pixels[id] === 0) {
      out.push(null);
      continue;
    }
    const li = bestIdx[id]!;
    out.push({
      pixels: pixels[id]!,
      bbox: [x0[id]!, y0[id]!, x1[id]!, y1[id]!],
      label: [li % w, Math.floor(li / w)],
    });
  }
  return out;
}
