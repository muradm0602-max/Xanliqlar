// Full-screen list of fatal problems (invalid data, stale map build).

import type { ValidationIssue } from '../core/data/guards';
import { t } from './i18n';

export function showErrors(root: HTMLElement, title: string, lines: readonly string[]): void {
  const box = document.createElement('div');
  box.className = 'error-screen';
  const h = document.createElement('h2');
  h.textContent = title;
  const ul = document.createElement('ul');
  for (const line of lines) {
    const li = document.createElement('li');
    li.textContent = line;
    ul.append(li);
  }
  box.append(h, ul);
  root.replaceChildren(box);
}

export function showDataErrors(root: HTMLElement, issues: readonly ValidationIssue[]): void {
  showErrors(
    root,
    t('errors.title'),
    issues.filter((i) => i.severity === 'error').map((i) => `${i.path}: ${i.message}`),
  );
}
