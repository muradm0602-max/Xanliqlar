import { createInitialState, type GameState } from './core/state';
import { advanceTurn, isGameOver } from './core/turn';
import { createMapView } from './render/mapView';
import { createHud } from './ui/hud';

function mustGet(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} not found`);
  return el;
}

async function main(): Promise<void> {
  let state: GameState = createInitialState(Date.now());

  await createMapView(mustGet('map'));
  const hud = createHud(mustGet('hud'), () => {
    state = advanceTurn(state);
    hud.render(state, isGameOver(state));
  });
  hud.render(state, isGameOver(state));
}

void main();
