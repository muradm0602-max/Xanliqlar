// Minimal reader for data/provinces.json used by build scripts (id + map colour).
// Full validation lives in src/core/data and runs in the game and in npm test.

import { readFileSync } from 'node:fs';
import type { ProvinceColorEntry } from './indexing.ts';

export function readProvinceColors(file: URL): ProvinceColorEntry[] {
  const raw: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(raw)) throw new Error(`${file.pathname}: expected an array`);
  return raw.map((r: unknown, i) => {
    if (typeof r !== 'object' || r === null) throw new Error(`provinces.json[${i}]: expected an object`);
    const { id, color } = r as { id?: unknown; color?: unknown };
    if (typeof id !== 'string' || typeof color !== 'string') {
      throw new Error(`provinces.json[${i}]: "id" and "color" must be strings`);
    }
    return { id, color };
  });
}
