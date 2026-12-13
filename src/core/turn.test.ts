import { describe, expect, it } from 'vitest';
import { createInitialState, END_DATE } from './state';
import { addMonth, advanceTurn, isGameOver } from './turn';

describe('turn', () => {
  it('rolls December over to January of the next year', () => {
    expect(addMonth({ year: 1747, month: 12 })).toEqual({ year: 1748, month: 1 });
  });

  it('advances one month per turn without mutating input', () => {
    const s0 = createInitialState(1);
    const s1 = advanceTurn(s0);
    expect(s0.turn).toBe(0);
    expect(s1.turn).toBe(1);
    expect(s1.date).toEqual({ year: 1747, month: 7 });
  });

  it('stops at the end date', () => {
    let s = createInitialState(1);
    while (!isGameOver(s)) s = advanceTurn(s);
    expect(s.date).toEqual(END_DATE);
    expect(advanceTurn(s)).toBe(s);
  });
});
