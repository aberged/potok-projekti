// The board's own settings, for whoever may edit the group: its name, its
// columns, what it has, and who writes and reads. Saving writes the config,
// and the rules of the collections come with it.

import { html, nothing, type TemplateResult } from 'lit-html';
import { FEATURES, newStatus, problems, settingsFrom, type Features, type Settings } from '../model/config';
import type { PotokRole } from '../potok';
import { TONES, type Tone } from '../model/types';
import { saveSettings } from '../store/actions';
import { getState, setState } from '../store/state';
import { icon, t, toneClass } from './common';

const TONE_WORDS: Record<Tone, 'toneNeutral' | 'toneInfo' | 'toneProgress' | 'toneSuccess' | 'toneWarning' | 'toneError'> = {
  neutral: 'toneNeutral',
  info: 'toneInfo',
  progress: 'toneProgress',
  success: 'toneSuccess',
  warning: 'toneWarning',
  error: 'toneError',
};

const FEATURE_WORDS: Record<keyof Features, 'featureComments' | 'featureChecklists' | 'featureDue' | 'featurePoints' | 'featureCalendar' | 'featurePresence'> = {
  comments: 'featureComments',
  checklists: 'featureChecklists',
  due: 'featureDue',
  points: 'featurePoints',
  calendar: 'featureCalendar',
  presence: 'featurePresence',
};

export function settingsView(): TemplateResult {
  const state = getState();
  const settings = state.settings;
  const found = problems(settings);

  const patch = (part: Partial<Settings>) => setState({ settings: { ...getState().settings, ...part } });

  const patchStatus = (index: number, part: Partial<Settings['statuses'][number]>) =>
    patch({ statuses: settings.statuses.map((status, at) => (at === index ? { ...status, ...part } : status)) });

  return html`
    <div class="pj-card">
      <h2 class="pj-card-title">${t('settingsTitle')}</h2>

      <label class="pj-label" style="margin-top:10px">
        ${t('settingsName')}
        <input class="pj-input" .value=${settings.name} maxlength="60" @change=${(event: Event) => patch({ name: (event.target as HTMLInputElement).value })} />
      </label>

      <h3 class="pj-small" style="margin-top:14px;font-weight:700">${t('columns')}</h3>
      <div class="pj-edit-rows">
        ${settings.statuses.map(
          (status, index) => html`<div class="pj-edit-row pj-row">
            <span class="pj-status ${toneClass(status.tone)}"><span class="pj-dot"></span></span>
            <input
              class="pj-input pj-grow"
              .value=${status.name}
              maxlength="40"
              aria-label=${t('columnName')}
              @change=${(event: Event) => patchStatus(index, { name: (event.target as HTMLInputElement).value })}
            />
            <select class="pj-select" style="max-width:130px" aria-label=${t('columnTone')} @change=${(event: Event) => patchStatus(index, { tone: (event.target as HTMLSelectElement).value as Tone })}>
              ${TONES.map((tone) => html`<option value=${tone} .selected=${tone === status.tone}>${t(TONE_WORDS[tone])}</option>`)}
            </select>
            <label class="pj-check" title=${t('markDone')}>
              <input type="checkbox" .checked=${status.done} @change=${(event: Event) => patchStatus(index, { done: (event.target as HTMLInputElement).checked })} />
              ${icon('check', 12)}
            </label>
            <button
              class="pj-icon-btn"
              title=${t('removeColumn')}
              aria-label=${t('removeColumn')}
              @click=${() => patch({ statuses: settings.statuses.filter((_, at) => at !== index) })}
            >
              ${icon('close', 14)}
            </button>
          </div>`,
        )}
      </div>
      <button class="pj-btn" style="margin-top:8px" @click=${() => patch({ statuses: [...settings.statuses, newStatus('', 'neutral')] })}>
        ${icon('plus', 14)}${t('addColumn')}
      </button>

      <h3 class="pj-small" style="margin-top:14px;font-weight:700">${t('features')}</h3>
      <div class="pj-row pj-row-wrap">
        ${FEATURES.map(
          (feature) => html`<label class="pj-check">
            <input
              type="checkbox"
              .checked=${settings.features[feature]}
              @change=${(event: Event) => patch({ features: { ...settings.features, [feature]: (event.target as HTMLInputElement).checked } })}
            />
            ${t(FEATURE_WORDS[feature])}
          </label>`,
        )}
      </div>

      <h3 class="pj-small" style="margin-top:14px;font-weight:700">${t('rolesTitle')}</h3>
      <p class="pj-small pj-muted">${t('rolesHint')}</p>
      <div class="pj-grid">
        <div>
          <p class="pj-small" style="font-weight:700">${t('whoWrites')}</p>
          <p class="pj-small pj-muted">${t('writesHint')}</p>
          ${roleBoxes(roleList(), settings.write, (keys) => patch({ write: keys }))}
        </div>
        <div>
          <p class="pj-small" style="font-weight:700">${t('whoReads')}</p>
          <p class="pj-small pj-muted">${t('readsHint')}</p>
          ${roleBoxes(roleList(), settings.read, (keys) => patch({ read: keys }))}
        </div>
      </div>
      <p class="pj-small pj-muted" style="margin-top:8px">${t('editorsHint')}</p>

      ${found.length > 0
        ? html`<p class="pj-small" style="color:var(--pj-error);margin-top:10px">${found.map((problem) => t(problem)).join(' · ')}</p>`
        : nothing}

      <div class="pj-row" style="margin-top:14px">
        <button class="pj-btn-primary" ?disabled=${found.length > 0} @click=${() => void saveSettings(getState().settings)}>${t('save')}</button>
        <button class="pj-btn-ghost" @click=${() => setState({ settings: settingsFrom(getState().config?.data) })}>${t('cancel')}</button>
      </div>
    </div>
  `;
}

function roleList(): PotokRole[] {
  const roles = getState().roles;
  const everyone: PotokRole = { key: 'everyone', name: t('allAssignees'), builtin: true };
  const rest = roles.filter((role) => role.key !== 'everyone');

  return [everyone, ...rest];
}

function roleBoxes(roles: PotokRole[], chosen: string[], change: (keys: string[]) => void): TemplateResult {
  return html`<div class="pj-row pj-row-wrap" style="margin-top:6px">
    ${roles.map(
      (role) => html`<label class="pj-check">
        <input
          type="checkbox"
          .checked=${chosen.includes(role.key)}
          @change=${(event: Event) => {
            const on = (event.target as HTMLInputElement).checked;
            change(on ? [...chosen, role.key] : chosen.filter((key) => key !== role.key));
          }}
        />
        ${role.name}
      </label>`,
    )}
  </div>`;
}
