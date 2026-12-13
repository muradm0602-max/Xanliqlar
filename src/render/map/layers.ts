// PixiJS layers: the recoloured province texture (world space) and the
// province names (screen space, so text stays sharp at any zoom).

import { CanvasSource, Container, Sprite, Text, Texture } from 'pixi.js';
import { worldToScreen, type Camera } from './camera';
import type { IdMap } from './idMap';
import type { ProvinceLabels } from './labels';
import { buildPalette, computeBorders, paint, unionRect, type Palette, type Rect } from './recolor';

const OWNER_EDGE = 0x1c1712;

export interface ProvinceLayer {
  readonly sprite: Sprite;
  /** ownerOf[index] = owner key (-1 unowned). Recomputes borders. */
  setOwners(ownerOf: ArrayLike<number>): void;
  /**
   * Fill colour per province index. With `changed`, only the bounding boxes of
   * those provinces are repainted (hover/selection); otherwise the whole map.
   */
  setColors(colorOf: (index: number) => number, changed?: readonly number[]): void;
}

/** bboxOf(index) = inclusive pixel bounds of a province (from province-labels.json). */
export function createProvinceLayer(map: IdMap, count: number, bboxOf: (index: number) => Rect | undefined): ProvinceLayer {
  const canvas = document.createElement('canvas');
  canvas.width = map.width;
  canvas.height = map.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available');
  const image = ctx.createImageData(map.width, map.height);
  const source = new CanvasSource({ resource: canvas, scaleMode: 'nearest' });
  const sprite = new Sprite(new Texture({ source }));

  let borders: Uint8Array = new Uint8Array(map.width * map.height);
  let palette: Palette | null = null;

  const redraw = (rect?: Rect): void => {
    if (!palette) return;
    paint(map, borders, palette, image.data, rect);
    if (rect) ctx.putImageData(image, 0, 0, rect.x0, rect.y0, rect.x1 - rect.x0 + 1, rect.y1 - rect.y0 + 1);
    else ctx.putImageData(image, 0, 0);
    source.update();
  };

  return {
    sprite,
    setOwners(ownerOf) {
      borders = computeBorders(map, ownerOf);
      redraw();
    },
    setColors(colorOf, changed) {
      palette = buildPalette(count, colorOf, OWNER_EDGE);
      if (changed === undefined) {
        redraw();
        return;
      }
      const rect = unionRect(changed.filter((i) => i > 0).map(bboxOf));
      if (rect) redraw(rect);
    },
  };
}

export interface LabelLayer {
  readonly container: Container;
  update(cam: Camera): void;
}

export function createLabelLayer(labels: ProvinceLabels, nameOf: (provinceId: string) => string): LabelLayer {
  const container = new Container();
  const items = labels.provinces.map((l) => {
    const text = new Text({
      text: nameOf(l.id),
      style: {
        fill: '#f6eedb',
        fontSize: 13,
        fontFamily: 'Georgia, "Times New Roman", serif',
        stroke: { color: '#1c1712', width: 3 },
      },
      resolution: Math.max(2, globalThis.devicePixelRatio || 1),
    });
    text.anchor.set(0.5);
    container.addChild(text);
    return { label: l, text, worldWidth: l.bbox[2] - l.bbox[0] + 1 };
  });

  return {
    container,
    update(cam) {
      for (const { label, text, worldWidth } of items) {
        const p = worldToScreen(cam, label.x + 0.5, label.y + 0.5);
        text.position.set(Math.round(p.x), Math.round(p.y));
        // Hide names that would overflow small provinces when zoomed out.
        text.visible = worldWidth * cam.scale >= text.width * 0.9;
      }
    },
  };
}
