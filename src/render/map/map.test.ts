import { describe, expect, it } from 'vitest';
import { constrain, fitCamera, MAX_SCALE, screenToWorld, worldToScreen, zoomAt, type Camera } from './camera';
import { idsFromRgba, pickIndex, type IdMap } from './idMap';
import { BORDER_NONE, BORDER_OWNER, BORDER_PROVINCE, buildPalette, computeBorders, mix, paint } from './recolor';

function idMap(rows: readonly string[]): IdMap {
  return { width: rows[0]!.length, height: rows.length, ids: Uint8Array.from(rows.join(''), (c) => Number(c)) };
}

describe('camera', () => {
  const cam: Camera = { x: 30, y: -10, scale: 2 };

  it('screenToWorld inverts worldToScreen', () => {
    const s = worldToScreen(cam, 12.5, 40);
    expect(screenToWorld(cam, s.x, s.y)).toEqual({ x: 12.5, y: 40 });
  });

  it('zoomAt keeps the point under the cursor fixed and clamps scale', () => {
    const before = screenToWorld(cam, 200, 150);
    const zoomed = zoomAt(cam, 200, 150, 1.5);
    const after = screenToWorld(zoomed, 200, 150);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    expect(zoomAt(cam, 0, 0, 1000).scale).toBe(MAX_SCALE);
  });

  it('fitCamera centres the world', () => {
    const c = fitCamera(800, 600, 1000, 700, 50);
    expect(c.scale).toBe(1);
    expect(c).toEqual({ scale: 1, x: 100, y: 50 });
  });

  it('constrain keeps part of the map on screen', () => {
    const c = constrain({ x: -5000, y: 5000, scale: 1 }, 800, 600, 1000, 700, 80);
    expect(c).toEqual({ scale: 1, x: 80 - 800, y: 700 - 80 });
  });
});

describe('id map', () => {
  it('reads the index from the red channel and picks by world position', () => {
    const map = idsFromRgba([1, 1, 1, 255, 2, 2, 2, 255], 2, 1);
    expect([...map.ids]).toEqual([1, 2]);
    expect(pickIndex(map, 1.7, 0.2)).toBe(2);
    expect(pickIndex(map, -0.1, 0)).toBe(0);
    expect(pickIndex(map, 2, 0)).toBe(0);
  });
});

describe('recolor', () => {
  // Provinces 1 and 2 share owner 0; province 3 belongs to owner 1.
  const map = idMap(['11112222', '11112222', '11112222', '11113333', '11113333']);
  const owners = [-1, 0, 0, 1];
  const at = (b: Uint8Array, x: number, y: number): number => b[y * map.width + x]!;

  it('marks thin province borders one-sided and thick owner borders two-sided', () => {
    const b = computeBorders(map, owners);
    expect(at(b, 3, 1)).toBe(BORDER_PROVINCE); // 1 | 2, same owner: only the left side
    expect(at(b, 4, 1)).toBe(BORDER_NONE);
    expect(at(b, 3, 3)).toBe(BORDER_OWNER); // 1 | 3, different owners: both sides
    expect(at(b, 4, 3)).toBe(BORDER_OWNER);
    expect(at(b, 2, 1)).toBe(BORDER_NONE); // interior
  });

  it('treats the image edge and off-map pixels as coast (owner border)', () => {
    const b = computeBorders(map, owners);
    expect(at(b, 2, 0)).toBe(BORDER_OWNER);
    expect(computeBorders(idMap(['000', '010', '000']), [-1, 0])[4]).toBe(BORDER_OWNER);
  });

  it('paints fill, darkened province edges and the owner edge colour', () => {
    const one = idMap(['12']);
    const palette = buildPalette(2, (i) => (i === 1 ? 0xff0000 : 0x00ff00), 0x010203);
    const out = new Uint8Array(8);
    paint(one, Uint8Array.from([BORDER_PROVINCE, BORDER_OWNER]), palette, out);
    expect([...out.slice(0, 4)]).toEqual([166, 0, 0, 255]);
    expect([...out.slice(4, 8)]).toEqual([1, 2, 3, 255]);
    paint(one, Uint8Array.from([BORDER_NONE, BORDER_NONE]), palette, out);
    expect([...out]).toEqual([255, 0, 0, 255, 0, 255, 0, 255]);
  });

  it('mixes colours per channel', () => {
    expect(mix(0x000000, 0xffffff, 0.5)).toBe(0x808080);
    expect(mix(0x102030, 0x102030, 0.7)).toBe(0x102030);
  });
});
