// Province partition by nearest seed (decision 1c in historical-boundaries-data.md).
// Every land pixel goes to the province of the nearest seed point. Pixels inside
// a fixed region (e.g. an OpenHistoricalMap khanate polygon) only consider seeds
// of provinces assigned to that region, so region borders are never crossed.

export interface SeedPoint {
  readonly x: number; // pixels
  readonly y: number;
  readonly province: number; // 1-based province index
  readonly region: number; // 0 = free, otherwise index into the region mask
}

export interface PartitionInput {
  readonly width: number;
  readonly height: number;
  readonly land: Uint8Array; // 1 = land
  readonly region: Uint8Array; // 0 = no fixed region
  readonly seeds: readonly SeedPoint[];
}

/** Returns province index per pixel (0 = water / off-map). */
export function partition(input: PartitionInput): Uint8Array {
  const { width, height, land, region, seeds } = input;
  const groups = new Map<number, SeedPoint[]>();
  for (const s of seeds) {
    const g = groups.get(s.region);
    if (g) g.push(s);
    else groups.set(s.region, [s]);
  }
  const free = groups.get(0) ?? [];
  const out = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const cy = y + 0.5;
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (!land[p]) continue;
      const candidates = groups.get(region[p]!) ?? free;
      const cx = x + 0.5;
      let best = 0;
      let bestD = Infinity;
      for (const s of candidates) {
        const d = (s.x - cx) ** 2 + (s.y - cy) ** 2;
        if (d < bestD) {
          bestD = d;
          best = s.province;
        }
      }
      out[p] = best;
    }
  }
  return out;
}

/** Regions that contain land but have no seeds of their own (they fall back to free seeds). */
export function regionsWithoutSeeds(input: PartitionInput, regionCount: number): number[] {
  const seeded = new Set(input.seeds.map((s) => s.region));
  const present = new Set<number>();
  for (let p = 0; p < input.region.length; p++) if (input.land[p] && input.region[p]) present.add(input.region[p]!);
  return Array.from({ length: regionCount }, (_, i) => i + 1).filter((r) => present.has(r) && !seeded.has(r));
}
