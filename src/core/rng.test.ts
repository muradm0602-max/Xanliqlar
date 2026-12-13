import { describe, expect, it } from 'vitest';
import { nextInt, nextRandom } from './rng';

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    expect(nextRandom(42)).toEqual(nextRandom(42));
  });

  it('produces values in [0, 1) and advances the seed', () => {
    let seed = 1;
    for (let i = 0; i < 1000; i++) {
      const r = nextRandom(seed);
      expect(r.value).toBeGreaterThanOrEqual(0);
      expect(r.value).toBeLessThan(1);
      expect(r.seed).not.toBe(seed);
      seed = r.seed;
    }
  });

  it('nextInt stays within inclusive bounds', () => {
    let seed = 7;
    for (let i = 0; i < 1000; i++) {
      const r = nextInt(seed, 1, 6);
      expect(r.value).toBeGreaterThanOrEqual(1);
      expect(r.value).toBeLessThanOrEqual(6);
      seed = r.seed;
    }
  });
});
