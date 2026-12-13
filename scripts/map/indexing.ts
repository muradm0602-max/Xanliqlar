// Province colour → index lookup for the build-time map pipeline.
// Index i + 1 corresponds to provinces[i]; index 0 means "off-map" (transparent pixel).

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array; // RGBA, row-major
}

export interface MapIssue {
  readonly severity: 'error' | 'warning';
  readonly message: string;
}

export interface ProvinceColorEntry {
  readonly id: string;
  readonly color: string; // "#RRGGBB"
}

export interface IndexResult {
  readonly ids: Uint8Array;
  readonly issues: MapIssue[];
}

export const MAX_PROVINCES = 255; // index must fit in one byte
const ALPHA_THRESHOLD = 128;
const MAX_UNKNOWN_REPORTED = 10;

export function parseHexColor(color: string): number | null {
  const m = /^#([0-9a-fA-F]{6})$/.exec(color);
  return m?.[1] === undefined ? null : Number.parseInt(m[1], 16);
}

export function toHex(rgb: number): string {
  return `#${rgb.toString(16).padStart(6, '0')}`;
}

function buildColorTable(provinces: readonly ProvinceColorEntry[], issues: MapIssue[]): Map<number, number> {
  const table = new Map<number, number>();
  if (provinces.length > MAX_PROVINCES) {
    issues.push({ severity: 'error', message: `too many provinces: ${provinces.length} > ${MAX_PROVINCES}` });
  }
  provinces.forEach((p, i) => {
    const rgb = parseHexColor(p.color);
    if (rgb === null) {
      issues.push({ severity: 'error', message: `${p.id}: invalid color "${p.color}"` });
      return;
    }
    const other = table.get(rgb);
    if (other !== undefined) {
      const otherId = provinces[other - 1]?.id ?? '?';
      issues.push({ severity: 'error', message: `${p.id}: color ${p.color} already used by ${otherId}` });
      return;
    }
    table.set(rgb, i + 1);
  });
  return table;
}

/** Maps every pixel to a province index. Unknown colours (e.g. anti-aliasing) are errors. */
export function indexPixels(img: RgbaImage, provinces: readonly ProvinceColorEntry[]): IndexResult {
  const issues: MapIssue[] = [];
  const { width, height, data } = img;
  const n = width * height;
  if (data.length !== n * 4) {
    issues.push({ severity: 'error', message: `image buffer is ${data.length} bytes, expected ${n * 4}` });
    return { ids: new Uint8Array(0), issues };
  }

  const table = buildColorTable(provinces, issues);
  const ids = new Uint8Array(n);
  const unknown = new Map<number, { count: number; x: number; y: number }>();

  for (let p = 0; p < n; p++) {
    const o = p * 4;
    if (data[o + 3]! < ALPHA_THRESHOLD) continue;
    const rgb = (data[o]! << 16) | (data[o + 1]! << 8) | data[o + 2]!;
    const index = table.get(rgb);
    if (index !== undefined) {
      ids[p] = index;
      continue;
    }
    const u = unknown.get(rgb);
    if (u) u.count++;
    else unknown.set(rgb, { count: 1, x: p % width, y: Math.floor(p / width) });
  }

  let reported = 0;
  for (const [rgb, u] of unknown) {
    if (reported++ >= MAX_UNKNOWN_REPORTED) break;
    issues.push({
      severity: 'error',
      message: `unknown color ${toHex(rgb)}: ${u.count} px, first at (${u.x}, ${u.y})`,
    });
  }
  if (unknown.size > MAX_UNKNOWN_REPORTED) {
    issues.push({
      severity: 'error',
      message: `${unknown.size - MAX_UNKNOWN_REPORTED} more unknown colors (anti-aliasing? draw with a hard-edged brush)`,
    });
  }
  return { ids, issues };
}
