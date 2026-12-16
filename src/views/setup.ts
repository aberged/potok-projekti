// The first visit: the board has no rules yet, so whoever may edit the group
// picks who writes and who reads, and the app saves its config with them.

import { html, type TemplateResult } from 'lit-html';
import { DEFAULT_SETTINGS, type Settings, type StatusDef } from '../model/config';
import type { PotokRole } from '../potok';
import { saveSettings } from '../store/actions';
import { getState, toast } from '../store/state';
import { icon, t } from './common';

export function setupView(): TemplateResult {
  const state = getState();

  if (!state.manage) {
    return html`<div class="pj-center">
      <p class="pj-big">${t('setupTitle')}</p>
      <p class="pj-small pj-muted">${t('setupPending')}</p>
    </div>`;
  }

  return html`<div class="pj-card">
    <h1 class="pj-title">${t('setupTitle')}</h1>
    <p class="pj-small pj-muted">${t('setupIntro')}</p>

    <p class="pj-chip" style="margin-top:10px">${t('setupStatusesHint')}</p>

    <h2 class="pj-small" style="margin-top:14px;font-weight:700">${t('whoWrites')}</h2>
    <p class="pj-small pj-muted">${t('writesHint')}</p>
    ${boxes('write', roleList(), ['everyone'])}

    <h2 class="pj-small" style="margin-top:14px;font-weight:700">${t('whoReads')}</h2>
    <p class="pj-small pj-muted">${t('readsHint')}</p>
    ${boxes('read', roleList(), ['everyone'])}

    <p class="pj-small pj-muted" style="margin-top:10px">${t('editorsHint')}</p>

    <div class="pj-row" style="margin-top:14px">
      <button class="pj-btn-primary" @click=${create}>${icon('check', 14)}${t('setupSave')}</button>
    </div>
  </div>`;
}

function roleList(): PotokRole[] {
  const roles = getState().roles;
  const everyone: PotokRole = { key: 'everyone', name: t('allAssignees'), builtin: true };

  return [everyone, ...roles.filter((role) => role.key !== 'everyone')];
}

function boxes(group: string, roles: PotokRole[], chosen: string[]): TemplateResult {
  return html`<div class="pj-row pj-row-wrap" style="margin-top:6px">
    ${roles.map(
      (role) => html`<label class="pj-check">
        <input type="checkbox" data-group=${group} value=${role.key} .checked=${chosen.includes(role.key)} />
        ${role.name}
      </label>`,
    )}
  </div>`;
}

function checked(group: string): string[] {
  return [...document.querySelectorAll<HTMLInputElement>(`input[data-group="${group}"]:checked`)].map((input) => input.value);
}

function create(): void {
  const write = checked('write');
  if (write.length === 0) {
    toast(t('noWriters'), 'error');
    return;
  }

  const statuses: StatusDef[] = [
    { key: 's.todo', name: t('defaultTodo'), tone: 'neutral', done: false },
    { key: 's.doing', name: t('defaultDoing'), tone: 'info', done: false },
    { key: 's.done', name: t('defaultDone'), tone: 'success', done: true },
  ];

  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    name: t('appName'),
    statuses,
    write,
    read: checked('read'),
  };

  void saveSettings(settings);
}
