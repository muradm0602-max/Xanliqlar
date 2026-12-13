// Map frame and projection (docs/rea/historical-boundaries-data.md, decision 7:
// the frame already reaches ~37°N so South Azerbaijan can be added later).
// Equirectangular with one standard parallel: error is a few percent at this
// size, invisible at game scale, and the inverse is trivial.

export type Pt = readonly [number, number];
export type Ring = readonly Pt[];

export interface Frame {
  readonly west: number;
  readonly east: number;
  readonly south: number;
  readonly north: number;
  readonly width: number; // output pixels
  readonly refLat: number; // standard parallel, degrees
}

export const FRAME: Frame = { west: 42.5, east: 51, south: 37, north: 44.5, width: 1280, refLat: 40.75 };

export interface Projection {
  readonly width: number;
  readonly height: number;
  /** [lon, lat] → [x, y] in pixels; y grows southwards. */
  project(p: Pt): Pt;
  unproject(p: Pt): Pt;
}

export function makeProjection(f: Frame): Projection {
  const cos = Math.cos((f.refLat * Math.PI) / 180);
  const k = f.width / ((f.east - f.west) * cos); // pixels per degree of latitude
  const height = Math.round((f.north - f.south) * k);
  return {
    width: f.width,
    height,
    project: ([lon, lat]) => [(lon - f.west) * cos * k, (f.north - lat) * k],
    unproject: ([x, y]) => [f.west + x / (cos * k), f.north - y / k],
  };
}

export function projectRings(rings: readonly Ring[], proj: Projection): Ring[] {
  return rings.map((r) => r.map((p) => proj.project(p)));
}
