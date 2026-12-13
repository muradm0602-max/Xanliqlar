// Province index map: one byte per pixel, 0 = off-map, i = provinces[i - 1].
// Produced at build time as public/map/province-ids.png (scripts/build-map.ts).

export interface IdMap {
  readonly width: number;
  readonly height: number;
  readonly ids: Uint8Array;
}

/** Index map from decoded RGBA pixels: the index is stored in the red channel. */
export function idsFromRgba(rgba: ArrayLike<number>, width: number, height: number): IdMap {
  const ids = new Uint8Array(width * height);
  for (let p = 0; p < ids.length; p++) ids[p] = rgba[p * 4] ?? 0;
  return { width, height, ids };
}

/** Province index at a world position (0 when outside the map). */
export function pickIndex(map: IdMap, wx: number, wy: number): number {
  const x = Math.floor(wx);
  const y = Math.floor(wy);
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return 0;
  return map.ids[y * map.width + x] ?? 0;
}

export async function loadIdMap(url: string): Promise<IdMap> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  // No colour management or premultiplication: pixel values are data, not colours.
  const bitmap = await createImageBitmap(await res.blob(), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas is not available');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return idsFromRgba(data, canvas.width, canvas.height);
}
