// The shell: the title and its numbers, the tabs, the filters, the screen, and
// the task sheet over it.

import { html, nothing, type TemplateResult } from 'lit-html';
import { counts } from '../model/board';
import { firstStatus } from '../model/config';
import { today } from '../model/format';
import type { Route, Screen } from '../model/route';
import { projects, tasks } from '../store/select';
import { go, navigate } from '../store/route';
import { EMPTY_DRAFT, getState, setState } from '../store/state';
import { boardView } from './board';
import { emptyBox, icon, t } from './common';
import { listView } from './list';
import { projectsView } from './projects';
import { settingsView } from './settings';
import { setupView } from './setup';
import { taskSheet } from './task';

const TABS: { screen: Screen; key: 'tabBoard' | 'tabList' | 'tabProjects' | 'tabSettings'; icon: 'board' | 'list' | 'folder' | 'settings' }[] = [
  { screen: 'board', key: 'tabBoard', icon: 'board' },
  { screen: 'list', key: 'tabList', icon: 'list' },
  { screen: 'projects', key: 'tabProjects', icon: 'folder' },
  { screen: 'settings', key: 'tabSettings', icon: 'settings' },
];

export function appView(): TemplateResult {
  const state = getState();

  return html`
    <div class="pj-shell">
      ${state.status === 'loading'
        ? html`<div class="pj-center"><p class="pj-big">${t('loading')}</p></div>`
        : state.status === 'error'
          ? errorView(state.error)
          : state.status === 'guest'
            ? guestView()
            : state.status === 'setup'
              ? setupView()
              : readyView()}
    </div>
    ${state.toast
      ? html`<div class="pj-toast ${state.toast.kind === 'error' ? 'error' : ''}" role="status">${state.toast.text}</div>`
      : nothing}
    ${state.open || state.creating ? taskSheet() : nothing}
  `;
}

function errorView(error: string | null): TemplateResult {
  return html`<div class="pj-center">
    <p class="pj-big">${t('failed')}</p>
    ${error ? html`<p class="pj-small pj-muted">${error}</p>` : nothing}
    <button class="pj-btn-primary" @click=${() => location.reload()}>${t('retry')}</button>
  </div>`;
}

function guestView(): TemplateResult {
  return html`<div class="pj-center">
    <p class="pj-big">${t('membersOnly')}</p>
    <button class="pj-btn-primary" @click=${() => void window.potok.openLogin()}>${t('logIn')}</button>
  </div>`;
}

function readyView(): TemplateResult {
  const state = getState();
  const board = counts(tasks(), state.settings, today());

  return html`
    <header class="pj-head">
      <div class="pj-grow">
        <h1 class="pj-title">${state.settings.name}</h1>
        <p class="pj-sub">
          ${t('openCount', { n: board.open })} · ${t('overdueCount', { n: board.overdue })}
          ${state.limitedRead ? html`· <span class="pj-warn-text">${t('limitedRead')}</span>` : nothing}
        </p>
      </div>
      <div class="pj-row">
        ${state.presence.length > 1 && state.settings.features.presence
          ? html`<span class="pj-chip" title=${state.presence.map((person) => person.username).join(', ')}
              >${icon('user', 12)}${t('presenceHere', { n: state.presence.length })}</span
            >`
          : nothing}
        <button class="pj-btn-primary" @click=${newTask}>
          ${icon('plus', 14)}<span>${t('newTask')}</span>
        </button>
      </div>
    </header>

    <nav class="pj-nav" aria-label=${t('nav')}>${navView()}</nav>

    ${state.route.screen === 'board' || state.route.screen === 'list' ? toolbarView() : nothing}

    <main>${screenView()}</main>
  `;
}

function navView(): TemplateResult[] {
  const state = getState();

  return TABS.filter((tab) => tab.screen !== 'settings' || state.manage).map(
    (tab) => html`<button
      class="pj-nav-btn ${state.route.screen === tab.screen ? 'on' : ''}"
      aria-current=${state.route.screen === tab.screen ? 'page' : 'false'}
      @click=${() => go(tab.screen)}
    >
      ${icon(tab.icon, 14)}<span>${t(tab.key)}</span>
    </button>`,
  );
}

function screenView(): TemplateResult {
  switch (getState().route.screen) {
    case 'list':
      return listView();
    case 'projects':
      return projectsView();
    case 'settings':
      return getState().manage ? settingsView() : emptyBox(t('forbidden'));
    default:
      return boardView();
  }
}

function toolbarView(): TemplateResult {
  const state = getState();
  const route = state.route;
  const list = projects();

  const search = (event: Event) => navigate({ q: (event.target as HTMLInputElement).value }, false);
  const pickProject = (event: Event) => {
    const value = (event.target as HTMLSelectElement).value;
    navigate({ project: value === '' ? null : value }, false);
  };

  return html`
    <div class="pj-toolbar">
      <label class="pj-row pj-grow pj-search">
        <span class="pj-sr">${t('searchLabel')}</span>
        ${icon('search', 15)}
        <input
          class="pj-input"
          type="search"
          .value=${route.q}
          placeholder=${t('searchPlaceholder')}
          @change=${search}
        />
      </label>

      <select class="pj-select" aria-label=${t('project')} .value=${route.project ?? ''} @change=${pickProject}>
        <option value="">${t('allProjects')}</option>
        ${list.map((project) => html`<option value=${project.key}>${project.name}</option>`)}
      </select>

      <button
        class="pj-chip ${route.mine ? 'on' : ''}"
        aria-pressed=${route.mine ? 'true' : 'false'}
        @click=${() => navigate({ mine: !route.mine }, false)}
      >
        ${icon('user', 12)}${t('mine')}
      </button>

      <button
        class="pj-chip ${route.overdue ? 'on' : ''}"
        aria-pressed=${route.overdue ? 'true' : 'false'}
        @click=${() => navigate({ overdue: !route.overdue }, false)}
      >
        ${icon('clock', 12)}${t('overdueOnly')}
      </button>

      ${hasFilters(route) ? html`<button class="pj-btn-ghost pj-small" @click=${clearFilters}>${t('clearFilters')}</button>` : nothing}
    </div>
  `;
}

function hasFilters(route: Route): boolean {
  return route.project !== null || route.mine || route.overdue || route.q.trim() !== '';
}

function clearFilters(): void {
  navigate({ project: null, mine: false, overdue: false, q: '' }, false);
}

function newTask(): void {
  const state = getState();
  setState({ creating: firstStatus(state.settings).key, draft: EMPTY_DRAFT });
  navigate({ task: null }, false);
}
