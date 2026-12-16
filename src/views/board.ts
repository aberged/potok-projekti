// The board: one column per status, a card per task, drag a card to another
// column. A tap opens the task, where the status can be changed too, since a
// finger's drag is not always the board's.

import { html, nothing, type TemplateResult } from 'lit-html';
import { filterTasks, groupBoard, type Filter } from '../model/board';
import type { Settings, StatusDef } from '../model/config';
import { isDoneStatus } from '../model/config';
import { today } from '../model/format';
import { checklistProgress } from '../model/task';
import type { Task } from '../model/types';
import { setStatus } from '../store/actions';
import { comments, projectOf, projects, tasks } from '../store/select';
import { openTask } from '../store/route';
import { EMPTY_DRAFT, getState, setState } from '../store/state';
import { avatar, dueText, emptyBox, icon, statusChip, t, toneClass } from './common';

export function boardView(): TemplateResult {
  const state = getState();
  const all = tasks();
  const visible = filterTasks(all, filterOf(), state.me?.id ?? null, today(), state.settings);

  return html`
    ${all.length === 0 ? emptyBox(t('emptyBoard')) : nothing}
    <div class="pj-board">${groupBoard(visible, state.settings).map((column) => columnView(column.status, column.tasks, state.settings))}</div>
    <p class="pj-small pj-muted" style="margin-top:8px">${t('dragHint')}</p>
  `;
}

export function filterOf(): Filter {
  const route = getState().route;

  return { project: route.project, assignee: null, q: route.q, mine: route.mine, overdue: route.overdue };
}

function columnView(status: StatusDef, list: Task[], settings: Settings): TemplateResult {
  return html`<section class="pj-col" aria-label=${status.name}>
    <header class="pj-col-head">
      <span class="pj-status ${toneClass(status.tone)}"><span class="pj-dot"></span></span>
      <h2 class="pj-col-name">${status.name}</h2>
      <span class="pj-col-count">${list.length}</span>
      <button
        class="pj-icon-btn"
        title=${t('quickAdd')}
        aria-label=${t('quickAdd')}
        @click=${() => setState({ creating: status.key, draft: EMPTY_DRAFT, open: null })}
      >
        ${icon('plus', 14)}
      </button>
    </header>
    <div
      class="pj-col-body"
      @dragover=${(event: DragEvent) => {
        event.preventDefault();
        (event.currentTarget as HTMLElement).classList.add('over');
      }}
      @dragleave=${(event: DragEvent) => (event.currentTarget as HTMLElement).classList.remove('over')}
      @drop=${(event: DragEvent) => void drop(event, status.key)}
    >
      ${list.length === 0 ? html`<p class="pj-small pj-muted" style="padding:8px">${t('emptyColumn')}</p>` : nothing}
      ${list.map((task) => cardView(task, settings))}
    </div>
  </section>`;
}

function cardView(task: Task, settings: Settings): TemplateResult {
  const project = projectOf(task.project);
  const progress = checklistProgress(task);
  const talk = settings.features.comments ? comments(task.key) : [];

  const drag = (event: DragEvent) => {
    event.dataTransfer?.setData('text/plain', task.key);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
    (event.currentTarget as HTMLElement).classList.add('dragging');
  };

  return html`<article
    class="pj-task"
    tabindex="0"
    role="button"
    aria-label=${`${task.title} — ${t('tapForDetails')}`}
    draggable="true"
    @dragstart=${drag}
    @dragend=${(event: DragEvent) => (event.currentTarget as HTMLElement).classList.remove('dragging')}
    @click=${() => openTask(task.key)}
    @keydown=${(event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openTask(task.key);
      }
    }}
  >
    <div class="pj-task-title">${task.title}</div>
    <div class="pj-task-meta">
      ${project ? html`<span class="pj-tag">${icon('folder', 12)}${project.name}</span>` : nothing}
      ${settings.features.due ? dueText(task.due, !isDoneStatus(settings, task.status)) : nothing}
      ${task.priority !== 'normal'
        ? html`<span class="pj-chip ${task.priority === 'high' ? 'pj-chip-overdue' : ''}"
            >${t(task.priority === 'high' ? 'priorityHigh' : 'priorityLow')}</span
          >`
        : nothing}
      ${settings.features.checklists && progress.total > 0
        ? html`<span class="pj-chip">${icon('check', 11)}${progress.done}/${progress.total}</span>`
        : nothing}
      ${settings.features.comments && talk.length > 0
        ? html`<span class="pj-chip">${icon('comment', 11)}${talk.length}</span>`
        : nothing}
      <span class="pj-grow"></span>
      ${task.assignee !== null ? avatar(task.assigneeName ?? `#${task.assignee}`) : nothing}
    </div>
  </article>`;
}

async function drop(event: DragEvent, status: string): Promise<void> {
  event.preventDefault();
  (event.currentTarget as HTMLElement).classList.remove('over');

  const key = event.dataTransfer?.getData('text/plain');
  const task = tasks().find((item) => item.key === key);

  if (!task || task.status === status) return;
  await setStatus(task, status);
}

/** The chip of a task in a list, and its column: what a board cannot show. */
export function taskStatus(task: Task): TemplateResult {
  const state = getState();
  return statusChip(state.settings.statuses.find((status) => status.key === task.status));
}

export function projectOptions(selected: string | null): TemplateResult {
  return html`<option value="">${t('noProject')}</option>
    ${projects().map((project) => html`<option value=${project.key} .selected=${project.key === selected}>${project.name}</option>`)}`;
}
