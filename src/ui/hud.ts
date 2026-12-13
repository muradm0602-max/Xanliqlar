import type { GameDate, GameState } from '../core/state';

// TODO(i18n): move player-facing strings into an i18n layer (CLAUDE.md §4.5).
const MONTHS_AZ = [
  'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun',
  'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr',
];

function formatDate(date: GameDate): string {
  return `${MONTHS_AZ[date.month - 1] ?? '?'} ${date.year}`;
}

export interface Hud {
  render(state: GameState, gameOver: boolean): void;
}

export function createHud(root: HTMLElement, onNextTurn: () => void): Hud {
  const dateEl = document.createElement('span');
  const button = document.createElement('button');
  button.textContent = 'Növbəti ay';
  button.addEventListener('click', onNextTurn);
  root.append(dateEl, button);

  return {
    render(state, gameOver) {
      dateEl.textContent = `${formatDate(state.date)} · növbə ${state.turn}`;
      button.disabled = gameOver;
    },
  };
}
