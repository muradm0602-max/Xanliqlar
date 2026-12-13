import { describe, expect, it } from 'vitest';
import { partition, regionsWithoutSeeds } from './partition.ts';
import { clipRing, fillRings, insideRings, stitchWays } from './polygons.ts';
import { FRAME, makeProjection, type Ring } from './projection.ts';

const square = (x0: number, y0: number, x1: number, y1: number): Ring => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const count = (m: Uint8Array): number => m.reduce((s, v) => s + v, 0);

describe('projection', () => {
  const proj = makeProjection(FRAME);

  it('maps the frame corners to the image corners and round-trips', () => {
    expect(proj.project([FRAME.west, FRAME.north])).toEqual([0, 0]);
    const [x, y] = proj.project([FRAME.east, FRAME.south]);
    expect(x).toBeCloseTo(FRAME.width);
    expect(y).toBeCloseTo(proj.height, 0);
    const [lon, lat] = proj.unproject(proj.project([49.87, 40.41]));
    expect(lon).toBeCloseTo(49.87);
    expect(lat).toBeCloseTo(40.41);
  });

  it('keeps the 2 MB budget: about 0.5 km per pixel, under 2 Mpx', () => {
    expect(proj.width * proj.height).toBeLessThan(2_000_000);
    const kmPerPx = (111.32 * (FRAME.north - FRAME.south)) / proj.height;
    expect(kmPerPx).toBeGreaterThan(0.4);
    expect(kmPerPx).toBeLessThan(0.7);
  });
});

describe('fillRings', () => {
  it('fills pixels whose centre is inside, without anti-aliasing', () => {
    const m = fillRings([square(1, 1, 3, 4)], 5, 5);
    expect(count(m)).toBe(6); // 2 × 3
    expect(m[1 * 5 + 1]).toBe(1);
    expect(m[0]).toBe(0);
  });

  it('treats an inner ring as a hole (even-odd)', () => {
    expect(count(fillRings([square(0, 0, 6, 6), square(2, 2, 4, 4)], 6, 6))).toBe(36 - 4);
  });

  it('leaves neither gaps nor overlaps between polygons sharing an edge', () => {
    const a = fillRings([[[0, 0], [7.3, 0], [2.6, 8], [0, 8]]], 8, 8);
    const b = fillRings([[[7.3, 0], [8, 0], [8, 8], [2.6, 8]]], 8, 8);
    for (let p = 0; p < 64; p++) expect(a[p]! + b[p]!).toBe(1);
  });

  it('ignores parts outside the image', () => {
    expect(count(fillRings([square(-10, -10, 2, 2)], 4, 4))).toBe(4);
  });
});

describe('clipRing', () => {
  it('clips a ring to a box', () => {
    const r = clipRing(square(-1, -1, 2, 2), { minX: 0, minY: 0, maxX: 10, maxY: 10 });
    expect(count(fillRings([r], 4, 4))).toBe(4);
  });

  it('returns an empty ring when fully outside', () => {
    expect(clipRing(square(20, 20, 30, 30), { minX: 0, minY: 0, maxX: 10, maxY: 10 })).toEqual([]);
  });
});

describe('stitchWays', () => {
  it('joins ways (in any direction) into closed rings and reports open chains', () => {
    const { rings, open } = stitchWays([
      [[0, 0], [4, 0], [4, 4]],
      [[0, 0], [0, 4], [4, 4]], // reversed relative to the chain
      [[10, 10], [11, 11]],
    ]);
    expect(rings).toHaveLength(1);
    expect(rings[0]).toHaveLength(5);
    expect(insideRings([2, 2], rings)).toBe(true);
    expect(open).toHaveLength(1);
  });
});

describe('partition', () => {
  const w = 10;
  const h = 4;
  const land = new Uint8Array(w * h).fill(1);
  land[0] = 0; // water

  it('assigns each land pixel to the nearest free seed', () => {
    const ids = partition({
      width: w, height: h, land, region: new Uint8Array(w * h),
      seeds: [{ x: 1, y: 2, province: 1, region: 0 }, { x: 9, y: 2, province: 2, region: 0 }],
    });
    expect(ids[0]).toBe(0);
    expect(ids[2 * w + 3]).toBe(1);
    expect(ids[2 * w + 6]).toBe(2);
  });

  it('never lets free seeds take pixels of a fixed region, and vice versa', () => {
    const region = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < 3; x++) region[y * w + x] = 1; // columns 0–2
    const input = {
      width: w, height: h, land, region,
      seeds: [
        { x: 9, y: 2, province: 1, region: 1 }, // far away, but the only seed of region 1
        { x: 1, y: 2, province: 2, region: 0 }, // close to region 1, but free
      ],
    };
    const ids = partition(input);
    expect(ids[2 * w + 1]).toBe(1);
    expect(ids[2 * w + 5]).toBe(2);
    expect(regionsWithoutSeeds(input, 2)).toEqual([]);
    expect(regionsWithoutSeeds({ ...input, seeds: input.seeds.slice(1) }, 1)).toEqual([1]);
  });
});
