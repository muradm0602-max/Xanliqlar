// Immutable game state. Everything the simulation needs lives here so that
// a save file is just JSON.stringify(state).

export interface GameDate {
  readonly year: number;
  readonly month: number; // 1..12
}

export interface GameState {
  readonly date: GameDate;
  readonly turn: number;
  readonly rngSeed: number;
}

// Nadir Shah's death (June 1747) opens the scenario; 1828 is the Treaty of Turkmenchay.
export const START_DATE: GameDate = { year: 1747, month: 6 };
export const END_DATE: GameDate = { year: 1828, month: 2 };

export function createInitialState(seed: number): GameState {
  return { date: START_DATE, turn: 0, rngSeed: seed >>> 0 };
}
