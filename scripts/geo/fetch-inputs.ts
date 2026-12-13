// Downloads open geodata once and writes small, clipped copies to assets/geo/
// (run: npm run geo:fetch). Only CC0 / public-domain sources (decision 2).
//
//   assets/geo/land.json    Natural Earth 1:10m land (public domain)
//   assets/geo/lakes.json   Natural Earth 1:10m lakes (public domain)
//   assets/geo/ohm.json     OpenHistoricalMap khanate relations (CC0)
//
// Raw downloads are cached in reference/geo-cache/ (git-ignored).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { clipRing, stitchWays } from './polygons.ts';
import { FRAME, type Pt, type Ring } from './projection.ts';

const root = new URL('../../', import.meta.url);
const path = (rel: string): URL => new URL(rel, root);

const NE_BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/';
const OVERPASS = 'https://overpass-api.openhistoricalmap.org/api/interpreter';
const OHM_RELATIONS = ['2958070', '2958068']; // Erivan, Nakhichevan khanates
const MARGIN = 1; // degrees around the frame, keeps clipping seams off-screen
const BOX = { minX: FRAME.west - MARGIN, maxX: FRAME.east + MARGIN, minY: FRAME.south - MARGIN, maxY: FRAME.north + MARGIN };

const round = (p: Pt): Pt => [Math.round(p[0] * 1e4) / 1e4, Math.round(p[1] * 1e4) / 1e4];
const today = new Date().toISOString().slice(0, 10);

async function cached(name: string, load: () => Promise<string>): Promise<string> {
  const dir = path('reference/geo-cache/');
  mkdirSync(dir, { recursive: true });
  const file = new URL(name, dir);
  if (existsSync(file)) return readFileSync(file, 'utf8');
  console.log(`fetching ${name} ...`);
  const text = await load();
  writeFileSync(file, text);
  return text;
}

async function get(url: string, init?: RequestInit): Promise<string> {
  const res = await fetch(url, { ...init, headers: { 'User-Agent': 'xanliqlar-map-build/0.1', ...init?.headers } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

function clipAll(rings: readonly Ring[]): Ring[] {
  return rings.map((r) => clipRing(r, BOX).map(round)).filter((r) => r.length >= 3);
}

interface GeoFeature {
  properties?: { featurecla?: string; name?: string } | null;
  geometry: { type: string; coordinates: unknown } | null;
}

/** Outer rings and holes of (Multi)Polygon features, as one even-odd ring list. */
function featureRings(features: readonly GeoFeature[]): Ring[] {
  const rings: Ring[] = [];
  for (const f of features) {
    const g = f.geometry;
    if (!g) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? (g.coordinates as unknown[]) : [];
    for (const poly of polys as Ring[][]) rings.push(...poly);
  }
  return rings;
}

const touchesBox = (r: Ring): boolean =>
  r.some((p) => p[0] >= BOX.minX && p[0] <= BOX.maxX && p[1] >= BOX.minY && p[1] <= BOX.maxY);

// Modern reservoirs (e.g. Mingachevir, 1953) did not exist in 1747–1828.
const isHistorical = (f: GeoFeature): boolean => f.properties?.featurecla !== 'Reservoir';

async function naturalEarth(layer: string, out: string, title: string): Promise<void> {
  const url = `${NE_BASE}${layer}.geojson`;
  const json = JSON.parse(await cached(`${layer}.geojson`, () => get(url))) as { features: GeoFeature[] };
  const kept = json.features.filter(isHistorical);
  const rings = clipAll(featureRings(kept).filter(touchesBox));
  const note = 'Modern reservoirs (featurecla "Reservoir") removed as anachronistic.';
  write(out, { source: title, license: 'Public domain (Natural Earth terms of use)', url, fetched: today, note, rings });
}

interface OverpassRelation {
  type: string;
  id: number;
  tags?: Record<string, string>;
  members?: { type: string; role: string; geometry?: { lat: number; lon: number }[] }[];
}

async function openHistoricalMap(): Promise<void> {
  const query = `[out:json][timeout:120];relation(id:${OHM_RELATIONS.join(',')});out geom;`;
  const text = await cached('ohm-khanates.json', () =>
    get(OVERPASS, { method: 'POST', body: new URLSearchParams({ data: query }) }),
  );
  const elements = (JSON.parse(text) as { elements: OverpassRelation[] }).elements;
  const regions = OHM_RELATIONS.map((id) => {
    const rel = elements.find((e) => e.type === 'relation' && String(e.id) === id);
    if (!rel) throw new Error(`OHM relation ${id} missing from Overpass response`);
    const ways = (rel.members ?? [])
      .filter((m) => m.type === 'way' && (m.role === 'outer' || m.role === 'inner') && m.geometry)
      .map((m) => m.geometry!.map((g): Pt => [g.lon, g.lat]));
    const { rings, open } = stitchWays(ways);
    if (open.length > 0) throw new Error(`OHM relation ${id}: ${open.length} unclosed way chain(s)`);
    const tags = rel.tags ?? {};
    return {
      ohmId: `r${id}`,
      name: tags['name:en'] ?? tags['name'] ?? '',
      start_date: tags['start_date'] ?? null,
      end_date: tags['end_date'] ?? null,
      sourceTag: tags['source'] ?? null,
      url: `https://www.openhistoricalmap.org/relation/${id}`,
      rings: clipAll(rings),
    };
  });
  write('assets/geo/ohm.json', {
    source: 'OpenHistoricalMap',
    license: 'CC0 1.0 (attribution requested, not required)',
    url: OVERPASS,
    fetched: today,
    regions,
  });
}

function write(rel: string, value: unknown): void {
  mkdirSync(path('assets/geo/'), { recursive: true });
  writeFileSync(path(rel), `${JSON.stringify(value)}\n`);
  console.log(`wrote ${rel} (${Math.round(readFileSync(path(rel)).length / 1024)} KB)`);
}

await naturalEarth('ne_10m_land', 'assets/geo/land.json', 'Natural Earth 1:10m Land v5.1.2');
await naturalEarth('ne_10m_lakes', 'assets/geo/lakes.json', 'Natural Earth 1:10m Lakes v5.1.2');
await openHistoricalMap();
