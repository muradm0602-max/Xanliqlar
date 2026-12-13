import { describe, expect, it } from 'vitest';

// Golden rule (CLAUDE.md §3): src/core never imports render, ui or pixi.js.
const FORBIDDEN = /from\s+['"](?:\.\.\/(?:render|ui)\b|pixi\.js)/;

const coreSources = import.meta.glob<string>('./**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('core isolation', () => {
  it('core modules do not import render/ui/pixi', () => {
    const offenders = Object.entries(coreSources)
      .filter(([, src]) => FORBIDDEN.test(src))
      .map(([path]) => path);
    expect(Object.keys(coreSources).length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });
});
