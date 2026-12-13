import { describe, expect, it } from 'vitest';
import { indexPixels, parseHexColor, type RgbaImage } from './indexing.ts';
import { componentSizes, computeAdjacency, type IdGrid } from './topology.ts';
import { computeGeometry } from './geometry.ts';

/** Builds an RGBA image from rows of single-char codes; '.' = transparent. */
function image(rows: readonly string[], colors: Readonly<Record<string, number>>): RgbaImage {
  const height = rows.length;
  const width = rows[0]!.length;
  const data = new Uint8Array(width * height * 4);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const o = (y * width + x) * 4;
      const rgb = colors[ch];
      if (rgb === undefined) return;
      data[o] = (rgb >> 16) & 0xff;
      data[o + 1] = (rgb >> 8) & 0xff;
      data[o + 2] = rgb & 0xff;
      data[o + 3] = 255;
    });
  });
  return { width, height, data };
}

/** Index grid from rows of digits ('0' = off-map). */
function grid(rows: readonly string[]): IdGrid {
  const width = rows[0]!.length;
  return { width, height: rows.length, ids: Uint8Array.from(rows.join(''), (c) => Number(c)) };
}

const COLORS = { a: 0xff0000, b: 0x00ff00, x: 0x123456 };
const PROVINCES = [
  { id: 'p_a', color: '#ff0000' },
  { id: 'p_b', color: '#00FF00' },
];

describe('indexPixels', () => {
  it('parses hex colours', () => {
    expect(parseHexColor('#00ff7f')).toBe(0x00ff7f);
    expect(parseHexColor('00ff7f')).toBeNull();
  });

  it('maps colours to 1-based indices and transparency to 0', () => {
    const { ids, issues } = indexPixels(image(['ab.', 'bb.'], COLORS), PROVINCES);
    expect(issues).toEqual([]);
    expect([...ids]).toEqual([1, 2, 0, 2, 2, 0]);
  });

  it('reports unknown colours with their first position', () => {
    const { issues } = indexPixels(image(['aax', 'bxb'], COLORS), PROVINCES);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain('#123456: 2 px, first at (2, 0)');
  });

  it('rejects duplicate and invalid province colours', () => {
    const { issues } = indexPixels(image(['a'], COLORS), [
      { id: 'one', color: '#ff0000' },
      { id: 'two', color: '#FF0000' },
      { id: 'bad', color: 'red' },
    ]);
    expect(issues.map((i) => i.message)).toEqual([
      'two: color #FF0000 already used by one',
      'bad: invalid color "red"',
    ]);
  });
});

describe('topology', () => {
  it('finds symmetric 4-neighbour adjacency, ignoring diagonals and off-map', () => {
    const g = grid(['1102', '1100', '0033']);
    const adj = computeAdjacency(g, 3);
    expect(adj[1]).toEqual([]); // 1 touches 3 only diagonally, 2 not at all
    expect(adj[2]).toEqual([]);
    const g2 = grid(['112', '332']);
    const adj2 = computeAdjacency(g2, 3);
    expect(adj2[1]).toEqual([2, 3]);
    expect(adj2[2]).toEqual([1, 3]);
    expect(adj2[3]).toEqual([1, 2]);
  });

  it('counts connected pieces per province, largest first', () => {
    const sizes = componentSizes(grid(['1121', '1101', '2221']), 2);
    expect(sizes[1]).toEqual([4, 3]);
    expect(sizes[2]).toEqual([3, 1]);
  });
});

describe('geometry', () => {
  it('puts the label at the deepest interior pixel and computes the bbox', () => {
    const g = grid(['00000000', '01111100', '01111100', '01111100', '01111100', '01111100', '00000000']);
    const geo = computeGeometry(g, 2);
    expect(geo[2]).toBeNull();
    expect(geo[1]).toEqual({ pixels: 25, bbox: [1, 1, 5, 5], label: [3, 3] });
  });
});
