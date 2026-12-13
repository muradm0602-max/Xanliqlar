// Province map view: loads the index map, paints provinces by owner, and
// handles zoom/pan, hover and selection. Push model: the view never writes
// to game state; callers push ownership via setOwners().

import { Application, Container } from 'pixi.js';
import type { GameData } from '../core/data/types';
import { constrain, fitCamera, pan, screenToWorld, zoomAt, type Camera } from './map/camera';
import { attachControls } from './map/controls';
import { loadIdMap, pickIndex, type IdMap } from './map/idMap';
import { parseLabels, type ProvinceLabels } from './map/labels';
import { createLabelLayer, createProvinceLayer } from './map/layers';
import { mix, parseHex } from './map/recolor';

const SEA_COLOR = 0x1b2a38;
const UNOWNED_COLOR = 0x8c8577;
const HOVER_TINT = 0.2;
const SELECT_TINT = 0.4;

export type Owners = Readonly<Record<string, string | null>>;

export interface MapViewOptions {
  readonly data: GameData;
  readonly labels: unknown; // data/province-labels.json
  readonly idMapUrl: string;
  readonly nameOf: (provinceId: string) => string;
  readonly onSelect: (provinceId: string | null) => void;
}

export interface MapView {
  setOwners(owners: Owners): void;
  select(provinceId: string | null): void;
}

/** The generated files must match provinces.json order; otherwise the build is stale. */
function checkConsistency(map: IdMap, labels: ProvinceLabels, data: GameData): void {
  const stale = 'map files are out of date: run npm run build:map';
  if (map.width !== labels.width || map.height !== labels.height) throw new Error(`size mismatch; ${stale}`);
  if (labels.provinces.length !== data.provinces.length) throw new Error(`province count mismatch; ${stale}`);
  data.provinces.forEach((p, i) => {
    const l = labels.provinces[i];
    if (l?.id !== p.id || l.index !== i + 1) throw new Error(`province order mismatch at ${p.id}; ${stale}`);
  });
  const max = map.ids.reduce((m, v) => (v > m ? v : m), 0);
  if (max > data.provinces.length) throw new Error(`unknown province index ${max}; ${stale}`);
}

export async function createMapView(container: HTMLElement, opts: MapViewOptions): Promise<MapView> {
  const { provinces, khanates } = opts.data;
  const count = provinces.length;
  const labels = parseLabels(opts.labels);
  const idMap = await loadIdMap(opts.idMapUrl);
  checkConsistency(idMap, labels, opts.data);

  const app = new Application();
  await app.init({
    resizeTo: container,
    background: SEA_COLOR,
    antialias: false,
    autoDensity: true,
    resolution: globalThis.devicePixelRatio || 1,
  });
  container.appendChild(app.canvas);

  const world = new Container();
  const bboxes = labels.provinces.map(({ bbox: [x0, y0, x1, y1] }) => ({ x0, y0, x1, y1 }));
  const provinceLayer = createProvinceLayer(idMap, count, (index) => bboxes[index - 1]);
  const labelLayer = createLabelLayer(labels, opts.nameOf);
  world.addChild(provinceLayer.sprite);
  app.stage.addChild(world, labelLayer.container);

  const khanateIndex = new Map(khanates.map((k, i) => [k.id, i]));
  const indexOf = new Map(provinces.map((p, i) => [p.id, i + 1]));
  let owners: Owners = Object.fromEntries(provinces.map((p) => [p.id, p.ownerId1747]));
  let hovered = 0;
  let selected = 0;
  let cam: Camera = fitCamera(idMap.width, idMap.height, app.screen.width, app.screen.height);

  const colorOf = (index: number): number => {
    const ownerId = owners[provinces[index - 1]?.id ?? ''] ?? null;
    const khanate = ownerId === null ? undefined : khanates[khanateIndex.get(ownerId) ?? -1];
    const base = khanate ? parseHex(khanate.color) : UNOWNED_COLOR;
    if (index === selected) return mix(base, 0xffffff, SELECT_TINT);
    if (index === hovered) return mix(base, 0xffffff, HOVER_TINT);
    return base;
  };

  const ownerKeys = (): Int32Array => {
    const keys = new Int32Array(count + 1).fill(-1);
    provinces.forEach((p, i) => {
      const o = owners[p.id];
      keys[i + 1] = o ? (khanateIndex.get(o) ?? -1) : -1;
    });
    return keys;
  };

  const applyCamera = (): void => {
    cam = constrain(cam, idMap.width, idMap.height, app.screen.width, app.screen.height);
    world.position.set(cam.x, cam.y);
    world.scale.set(cam.scale);
    labelLayer.update(cam);
  };

  const setHovered = (index: number): void => {
    container.style.cursor = index ? 'pointer' : '';
    if (index === hovered) return;
    const previous = hovered;
    hovered = index;
    provinceLayer.setColors(colorOf, [previous, index]);
  };

  const setSelected = (index: number): void => {
    if (index === selected) return;
    const previous = selected;
    selected = index;
    provinceLayer.setColors(colorOf, [previous, index]);
  };

  const pickAt = (sx: number, sy: number): number => {
    const w = screenToWorld(cam, sx, sy);
    return pickIndex(idMap, w.x, w.y);
  };

  provinceLayer.setOwners(ownerKeys());
  provinceLayer.setColors(colorOf);
  applyCamera();
  app.renderer.on('resize', applyCamera);

  attachControls(container, {
    onPan: (dx, dy) => {
      cam = pan(cam, dx, dy);
      applyCamera();
    },
    onZoom: (sx, sy, factor) => {
      cam = zoomAt(cam, sx, sy, factor);
      applyCamera();
    },
    onHover: (sx, sy) => setHovered(pickAt(sx, sy)),
    onLeave: () => setHovered(0),
    onClick: (sx, sy) => {
      const index = pickAt(sx, sy);
      setSelected(index);
      opts.onSelect(index ? (provinces[index - 1]?.id ?? null) : null);
    },
  });

  return {
    setOwners(next) {
      owners = { ...next };
      provinceLayer.setOwners(ownerKeys());
      provinceLayer.setColors(colorOf);
    },
    select(provinceId) {
      setSelected(provinceId === null ? 0 : (indexOf.get(provinceId) ?? 0));
    },
  };
}
