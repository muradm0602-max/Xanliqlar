// Side panel with details of the selected province. DOM only via textContent.

import type { Khanate, Province, SourceEntry } from '../core/data/types';
import { localName, t, type StringKey } from './i18n';

export interface ProvinceInfo {
  readonly province: Province;
  readonly owner: Khanate | null;
  readonly sources: ReadonlyMap<string, SourceEntry>; // ref → entry
}

export interface ProvincePanel {
  show(info: ProvinceInfo | null): void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className !== undefined) node.className = className;
  return node;
}

function row(dl: HTMLDListElement, label: string, value: Node | string): void {
  const dd = el('dd');
  dd.append(value);
  dl.append(el('dt', label), dd);
}

function sourceList(info: ProvinceInfo): Node {
  const refs = info.province.sources;
  if (refs.length === 0) return document.createTextNode(t('panel.noSources'));
  const ul = el('ul');
  for (const s of refs) {
    const entry = info.sources.get(s.ref);
    const page = s.page === undefined ? '' : `, s. ${s.page}`;
    const li = el('li', `${s.ref}${page}`);
    if (entry) li.title = entry.citation;
    ul.append(li);
  }
  return ul;
}

export function createProvincePanel(root: HTMLElement, onClose: () => void): ProvincePanel {
  root.hidden = true;
  return {
    show(info) {
      root.replaceChildren();
      root.hidden = info === null;
      if (info === null) return;

      const close = el('button', '×', 'panel-close');
      close.type = 'button';
      close.title = t('panel.close');
      close.setAttribute('aria-label', t('panel.close'));
      close.addEventListener('click', () => {
        root.hidden = true;
        onClose();
      });

      const dl = el('dl');
      const ownerSwatch = el('span', undefined, 'swatch');
      if (info.owner) ownerSwatch.style.background = info.owner.color;
      const owner = el('span');
      owner.append(ownerSwatch, info.owner ? localName(info.owner) : t('panel.unowned'));
      row(dl, t('panel.owner'), owner);
      row(dl, t('panel.confidence'), t(`confidence.${info.province.confidence}` satisfies StringKey));
      row(dl, t('panel.sources'), sourceList(info));
      if (info.province.notes) row(dl, t('panel.notes'), info.province.notes);

      root.append(close, el('h2', localName(info.province)), dl);
    },
  };
}
