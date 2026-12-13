import adjacency from '../data/adjacency.json';
import khanates from '../data/khanates.json';
import labels from '../data/province-labels.json';
import provinces from '../data/provinces.json';
import sources from '../data/sources.json';
import { hasErrors, loadData } from './core/data/load';
import type { GameData } from './core/data/types';
import { createInitialState, type GameState } from './core/state';
import { advanceTurn, isGameOver } from './core/turn';
import { createMapView } from './render/mapView';
import { showDataErrors, showErrors } from './ui/errorScreen';
import { createHud } from './ui/hud';
import { localName, t } from './ui/i18n';
import { createProvincePanel, type ProvinceInfo } from './ui/provincePanel';

function mustGet(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} not found`);
  return el;
}

function provinceInfo(data: GameData, provinceId: string): ProvinceInfo | null {
  const province = data.provinces.find((p) => p.id === provinceId);
  if (!province) return null;
  const owner = data.khanates.find((k) => k.id === province.ownerId1747) ?? null;
  return { province, owner, sources: new Map(data.sources.map((s) => [s.ref, s])) };
}

async function main(): Promise<void> {
  const mapRoot = mustGet('map');
  const { data, issues } = loadData({ provinces, khanates, sources, adjacency });
  for (const i of issues) if (i.severity === 'warning') console.warn(`data warning: ${i.path}: ${i.message}`);
  if (hasErrors(issues)) {
    showDataErrors(mapRoot, issues);
    return;
  }

  let state: GameState = createInitialState(Date.now());
  const hud = createHud(mustGet('hud'), () => {
    state = advanceTurn(state);
    hud.render(state, isGameOver(state));
  });
  hud.render(state, isGameOver(state));

  const names = new Map(data.provinces.map((p) => [p.id, localName(p)]));
  const panel = createProvincePanel(mustGet('panel'), () => mapView.select(null));
  const mapView = await createMapView(mapRoot, {
    data,
    labels,
    idMapUrl: `${import.meta.env.BASE_URL}map/province-ids.png`,
    nameOf: (id) => names.get(id) ?? id,
    onSelect: (id) => panel.show(id === null ? null : provinceInfo(data, id)),
  });
}

main().catch((err: unknown) => {
  console.error(err);
  showErrors(mustGet('map'), t('errors.load'), [err instanceof Error ? err.message : String(err)]);
});
