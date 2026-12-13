// Seeded PRNG (mulberry32). The state is a plain number so it can live
// inside GameState and be saved/loaded, keeping the simulation deterministic.

export interface RngResult {
  readonly value: number; // in [0, 1)
  readonly seed: number; // next seed to store back into state
}

export function nextRandom(seed: number): RngResult {
  const s = (seed + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, seed: s };
}

/** Integer in [min, max] inclusive. */
export function nextInt(seed: number, min: number, max: number): RngResult {
  const r = nextRandom(seed);
  return { value: min + Math.floor(r.value * (max - min + 1)), seed: r.seed };
}
