// Province topology from an index grid: neighbours and connected pieces.

export interface IdGrid {
  readonly width: number;
  readonly height: number;
  readonly ids: Uint8Array; // 0 = off-map, 1..count = province index
}

/** 4-neighbour adjacency. Result[i] = sorted neighbour indices of province i (result[0] is empty). */
export function computeAdjacency(grid: IdGrid, count: number): number[][] {
  const { width, height, ids } = grid;
  const sets = Array.from({ length: count + 1 }, () => new Set<number>());
  const link = (a: number, b: number): void => {
    if (a === b || a === 0 || b === 0) return;
    sets[a]?.add(b);
    sets[b]?.add(a);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const a = ids[i]!;
      if (x + 1 < width) link(a, ids[i + 1]!);
      if (y + 1 < height) link(a, ids[i + width]!);
    }
  }
  return sets.map((s) => [...s].sort((a, b) => a - b));
}

/** Pixel counts of the 4-connected pieces of each province, largest first. */
export function componentSizes(grid: IdGrid, count: number): number[][] {
  const { width, height, ids } = grid;
  const n = width * height;
  const seen = new Uint8Array(n);
  const stack = new Int32Array(n);
  const result: number[][] = Array.from({ length: count + 1 }, () => []);

  for (let start = 0; start < n; start++) {
    const id = ids[start]!;
    if (id === 0 || seen[start]) continue;
    let size = 0;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    while (top > 0) {
      const p = stack[--top]!;
      size++;
      const x = p % width;
      const visit = (q: number): void => {
        if (!seen[q] && ids[q] === id) {
          seen[q] = 1;
          stack[top++] = q;
        }
      };
      if (x > 0) visit(p - 1);
      if (x + 1 < width) visit(p + 1);
      if (p >= width) visit(p - width);
      if (p + width < n) visit(p + width);
    }
    result[id]?.push(size);
  }
  for (const sizes of result) sizes.sort((a, b) => b - a);
  return result;
}
