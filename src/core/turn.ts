import type { GameDate, GameState } from './state';
import { END_DATE } from './state';

export function addMonth(date: GameDate): GameDate {
  return date.month === 12
    ? { year: date.year + 1, month: 1 }
    : { year: date.year, month: date.month + 1 };
}

export function compareDates(a: GameDate, b: GameDate): number {
  return a.year !== b.year ? a.year - b.year : a.month - b.month;
}

export function isGameOver(state: GameState): boolean {
  return compareDates(state.date, END_DATE) >= 0;
}

/** One turn = one month. Pure: returns a new state. */
export function advanceTurn(state: GameState): GameState {
  if (isGameOver(state)) return state;
  return { ...state, date: addMonth(state.date), turn: state.turn + 1 };
}
