// CPU recolouring of the province map (docs/rea/openfront-map-loading-render.md:
// "index + palette"). Borders are recomputed only when ownership changes;
// hover/selection only rebuild the small palette and repaint.

import type { IdMap } from './idMap';

export const BORDER_NONE = 0;
export const BORDER_PROVINCE = 1; // 1 px, between provinces of the same owner
export const BORDER_OWNER = 2; // 2 px, between owners and along the coast

const OFF_MAP = -2;

/**
 * Border class per pixel. `ownerOf[index]` is an owner key (any integer, -1 = unowned).
 * Owner borders are marked on both sides (thick); province borders only towards the
 * right/bottom neighbour (thin).
 */
export function computeBorders(map: IdMap, ownerOf: ArrayLike<number>): Uint8Array {
  const { width: w, height: h, ids } = map;
  const out = new Uint8Array(w * h);
  const owner = (id: number): number => (id === 0 ? OFF_MAP : (ownerOf[id] ?? -1));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = ids[i]!;
      if (a === 0) continue;
      const oa = owner(a);
      let cls = BORDER_NONE;
      const check = (b: number, thin: boolean): void => {
        if (b === a || cls === BORDER_OWNER) return;
        if (owner(b) !== oa) cls = BORDER_OWNER;
        else if (thin) cls = BORDER_PROVINCE;
      };
      check(x + 1 < w ? ids[i + 1]! : 0, true);
      check(y + 1 < h ? ids[i + w]! : 0, true);
      check(x > 0 ? ids[i - 1]! : 0, false);
      check(y > 0 ? ids[i - w]! : 0, false);
      out[i] = cls;
    }
  }
  return out;
}

export interface Palette {
  readonly fill: Uint8Array; // RGBA per index; index 0 = off-map
  readonly provinceEdge: Uint8Array; // RGBA per index
  readonly ownerEdge: number; // 0xRRGGBB
}

export function parseHex(color: string): number {
  return Number.parseInt(color.replace('#', ''), 16) & 0xffffff;
}

/** Linear blend of two 0xRRGGBB colours (t = 0 → a, t = 1 → b). */
export function mix(a: number, b: number, t: number): number {
  const ch = (shift: number): number => {
    const ca = (a >> shift) & 0xff;
    const cb = (b >> shift) & 0xff;
    return Math.round(ca + (cb - ca) * t) << shift;
  };
  return ch(16) | ch(8) | ch(0);
}

function put(buf: Uint8Array, index: number, rgb: number, alpha: number): void {
  const o = index * 4;
  buf[o] = (rgb >> 16) & 0xff;
  buf[o + 1] = (rgb >> 8) & 0xff;
  buf[o + 2] = rgb & 0xff;
  buf[o + 3] = alpha;
}

/** colorOf(index) gives the fill for indices 1..count; index 0 is transparent. */
export function buildPalette(count: number, colorOf: (index: number) => number, ownerEdge: number): Palette {
  const fill = new Uint8Array((count + 1) * 4);
  const provinceEdge = new Uint8Array((count + 1) * 4);
  for (let i = 1; i <= count; i++) {
    const c = colorOf(i);
    put(fill, i, c, 255);
    put(provinceEdge, i, mix(c, 0x000000, 0.35), 255);
  }
  return { fill, provinceEdge, ownerEdge };
}

/** Inclusive pixel rectangle. */
export interface Rect {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** Smallest rectangle covering all given rectangles (null if none). */
export function unionRect(rects: readonly (Rect | undefined)[]): Rect | null {
  let r: Rect | null = null;
  for (const b of rects) {
    if (!b) continue;
    r = r === null ? b : {
      x0: Math.min(r.x0, b.x0), y0: Math.min(r.y0, b.y0),
      x1: Math.max(r.x1, b.x1), y1: Math.max(r.y1, b.y1),
    };
  }
  return r;
}

/**
 * Writes RGBA pixels into `out` (length width * height * 4). With `rect`, only
 * that area is repainted — used for hover/selection so a full 2 Mpx map does
 * not have to be redrawn on every mouse move.
 */
export function paint(
  map: IdMap, borders: Uint8Array, palette: Palette, out: Uint8ClampedArray | Uint8Array, rect?: Rect,
): void {
  const { ids, width } = map;
  const x0 = Math.max(0, rect?.x0 ?? 0);
  const y0 = Math.max(0, rect?.y0 ?? 0);
  const x1 = Math.min(width - 1, rect?.x1 ?? width - 1);
  const y1 = Math.min(map.height - 1, rect?.y1 ?? map.height - 1);
  const er = (palette.ownerEdge >> 16) & 0xff;
  const eg = (palette.ownerEdge >> 8) & 0xff;
  const eb = palette.ownerEdge & 0xff;
  for (let y = y0; y <= y1; y++) for (let p = y * width + x0, end = y * width + x1; p <= end; p++) {
    const o = p * 4;
    const cls = borders[p]!;
    if (cls === BORDER_OWNER) {
      out[o] = er;
      out[o + 1] = eg;
      out[o + 2] = eb;
      out[o + 3] = 255;
      continue;
    }
    const src = cls === BORDER_PROVINCE ? palette.provinceEdge : palette.fill;
    const s = ids[p]! * 4;
    out[o] = src[s]!;
    out[o + 1] = src[s + 1]!;
    out[o + 2] = src[s + 2]!;
    out[o + 3] = src[s + 3]!;
  }
}
