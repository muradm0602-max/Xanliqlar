import type { GameDate, GameState } from '../core/state';
import { monthName, t } from './i18n';

function formatDate(date: GameDate): string {
  return `${monthName(date.month)} ${date.year}`;
}

export interface Hud {
  render(state: GameState, gameOver: boolean): void;
}

export function createHud(root: HTMLElement, onNextTurn: () => void): Hud {
  const dateEl = document.createElement('span');
  const button = document.createElement('button');
  button.textContent = t('hud.nextTurn');
  button.addEventListener('click', onNextTurn);
  root.append(dateEl, button);

  return {
    render(state, gameOver) {
      dateEl.textContent = `${formatDate(state.date)} · ${t('hud.turn')} ${state.turn}`;
      button.disabled = gameOver;
    },
  };
}
