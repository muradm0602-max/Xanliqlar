// Polygon helpers: rectangle clipping, way stitching, scanline fill.
// All fills use the even-odd rule, so a polygon with holes, or a whole
// multipolygon, is simply a list of rings.

import type { Pt, Ring } from './projection.ts';

export interface Box {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/**
 * Sutherland–Hodgman clip of one ring to a box. Concave rings may gain
 * zero-area edges along the box border; clip with a margin around the frame
 * so those never reach visible pixels.
 */
export function clipRing(ring: Ring, box: Box): Ring {
  type Side = { inside: (p: Pt) => boolean; cut: (a: Pt, b: Pt) => Pt };
  const atX = (a: Pt, b: Pt, x: number): Pt => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
  const atY = (a: Pt, b: Pt, y: number): Pt => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y];
  const sides: Side[] = [
    { inside: (p) => p[0] >= box.minX, cut: (a, b) => atX(a, b, box.minX) },
    { inside: (p) => p[0] <= box.maxX, cut: (a, b) => atX(a, b, box.maxX) },
    { inside: (p) => p[1] >= box.minY, cut: (a, b) => atY(a, b, box.minY) },
    { inside: (p) => p[1] <= box.maxY, cut: (a, b) => atY(a, b, box.maxY) },
  ];
  let out: Pt[] = [...ring];
  for (const side of sides) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i]!;
      const prev = input[(i + input.length - 1) % input.length]!;
      if (side.inside(cur)) {
        if (!side.inside(prev)) out.push(side.cut(prev, cur));
        out.push(cur);
      } else if (side.inside(prev)) {
        out.push(side.cut(prev, cur));
      }
    }
    if (out.length === 0) break;
  }
  return out;
}

const same = (a: Pt, b: Pt): boolean => a[0] === b[0] && a[1] === b[1];

/** Joins open ways that share end points into closed rings. Unclosable chains are returned in `open`. */
export function stitchWays(ways: readonly Ring[]): { rings: Ring[]; open: Ring[] } {
  const pool = ways.filter((w) => w.length >= 2).map((w) => [...w]);
  const rings: Ring[] = [];
  const open: Ring[] = [];
  while (pool.length > 0) {
    const chain = pool.pop()!;
    let extended = true;
    while (!same(chain[0]!, chain[chain.length - 1]!) && extended) {
      extended = false;
      const end = chain[chain.length - 1]!;
      const i = pool.findIndex((w) => same(w[0]!, end) || same(w[w.length - 1]!, end));
      if (i >= 0) {
        const next = pool.splice(i, 1)[0]!;
        if (!same(next[0]!, end)) next.reverse();
        chain.push(...next.slice(1));
        extended = true;
      }
    }
    (same(chain[0]!, chain[chain.length - 1]!) && chain.length >= 4 ? rings : open).push(chain);
  }
  return { rings, open };
}

/**
 * Even-odd scanline fill in pixel space. A pixel is inside when its centre is;
 * no anti-aliasing, so neighbouring polygons sharing an edge neither overlap nor gap.
 */
export function fillRings(rings: readonly Ring[], width: number, height: number): Uint8Array {
  const mask = new Uint8Array(width * height);
  const xs: number[] = [];
  for (let y = 0; y < height; y++) {
    const yc = y + 0.5;
    xs.length = 0;
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]!;
        const b = ring[(i + 1) % ring.length]!;
        if (a[1] <= yc !== b[1] <= yc) xs.push(a[0] + ((yc - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const from = Math.max(0, Math.ceil(xs[i]! - 0.5));
      const to = Math.min(width, Math.ceil(xs[i + 1]! - 0.5));
      mask.fill(1, y * width + from, y * width + Math.max(from, to));
    }
  }
  return mask;
}

/** Ray-casting point-in-polygon test (even-odd), for validating seeds. */
export function insideRings(p: Pt, rings: readonly Ring[]): boolean {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i]!;
      const b = ring[j]!;
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) {
        inside = !inside;
      }
    }
  }
  return inside;
}
