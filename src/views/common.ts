// Shared bits of every screen: the words, the icons, a due date as people say
// it, and the small chips of a card.

import { html, nothing, type TemplateResult } from 'lit-html';
import type { Key, Values } from '../i18n';
import { translator } from '../i18n';
import type { StatusDef } from '../model/config';
import { formatDay, gap, today } from '../model/format';
import type { Tone } from '../model/types';

export function t(key: Key, values?: Values): string {
  return translator(document.documentElement.lang || 'sr')(key, values);
}

export function lang() {
  return translator(document.documentElement.lang || 'sr').lang;
}

export type IconName =
  | 'plus'
  | 'close'
  | 'search'
  | 'calendar'
  | 'trash'
  | 'check'
  | 'comment'
  | 'clock'
  | 'user'
  | 'board'
  | 'list'
  | 'folder'
  | 'settings'
  | 'left'
  | 'right'
  | 'dots';

const PATHS: Record<IconName, string> = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 18 18 6M6 6l12 12',
  search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Zm10.5 3-4.6-4.6',
  calendar:
    'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0V11.25h18v7.5',
  trash: 'M4 7h16M9 7V5h6v2m-8 0 1 13h8l1-13M10 11v6M14 11v6',
  check: 'm4.5 12.75 6 6 9-13.5',
  comment: 'M8 10h8M8 14h5m-9 6V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 4Z',
  clock: 'M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  user: 'M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.25a7.5 7.5 0 0 1 15 0',
  board: 'M4 5h5v14H4zM10 5h4v9h-4zM15 5h5v6h-5z',
  list: 'M4 6h16M4 12h16M4 18h16',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  settings:
    'M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 0 1 1.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.559.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 0 1-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.398.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 0 1-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.506-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 0 1 .12-1.45l.773-.773a1.125 1.125 0 0 1 1.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894Z',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  dots: 'M6 12h.01M12 12h.01M18 12h.01',
};

export function icon(name: IconName, size = 16): TemplateResult {
  return html`<svg
    class="inline-block shrink-0"
    width=${size}
    height=${size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d=${PATHS[name]}></path>
  </svg>`;
}

export function toneClass(tone: Tone): string {
  return `pj-tone-${tone}`;
}

export function avatar(name: string | null): TemplateResult {
  const initial = (name ?? '?').trim().charAt(0).toUpperCase() || '?';

  return html`<span class="pj-avatar" title=${name ?? ''} aria-hidden="true">${initial}</span>`;
}

export function dueText(due: string | null, late = true): TemplateResult | typeof nothing {
  if (due === null) return nothing;

  const now = today();
  const days = gap(due, now);
  let text: string;

  if (days === 0) text = t('dueToday');
  else if (days === 1) text = t('tomorrow');
  else if (days === -1) text = t('yesterday');
  else if (days !== null && days < -1) text = t('daysAgo', { n: -days });
  else text = formatDay(due, lang());

  const isLate = late && days !== null && days < 0;

  return html`<span class=${isLate ? 'pj-chip pj-chip-overdue' : 'pj-chip'} title=${formatDay(due, lang())}
    >${icon('clock', 12)}${text}</span
  >`;
}

export function statusChip(status: StatusDef | undefined): TemplateResult {
  if (!status) return html`<span class="pj-chip">—</span>`;

  return html`<span class="pj-status ${toneClass(status.tone)}">
    <span class="pj-dot"></span>${status.name}
  </span>`;
}

export function emptyBox(text: string): TemplateResult {
  return html`<div class="pj-empty pj-small">${text}</div>`;
}
