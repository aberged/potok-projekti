// The task, over the board: its fields, its checklist, its comments and its
// history. Every change is written at once; only the title and the description
// wait for Save, so a long text is not a write per letter.

import { html, nothing, type TemplateResult } from 'lit-html';
import { statusName } from '../model/config';
import { formatDay, isDay } from '../model/format';
import { changesBetween, type Change, type Field } from '../model/history';
import type { Priority, Task } from '../model/types';
import {
  addComment,
  addItem,
  addToCalendar,
  createTask,
  deleteComment,
  deleteTask,
  removeItem,
  saveTaskWords,
  setAssignee,
  setDue,
  setPoints,
  setPriority,
  setProject,
  setStatus,
  toggleItem,
} from '../store/actions';
import { assignees, comments, projectOf, revisions } from '../store/select';
import { closeTask } from '../store/route';
import { EMPTY_DRAFT, getState, setState } from '../store/state';
import { icon, lang, t } from './common';
import { projectOptions } from './board';

const FIELD_WORDS: Record<Field, 'fieldTitle' | 'fieldNote' | 'fieldStatus' | 'fieldAssignee' | 'fieldDue' | 'fieldPriority' | 'fieldPoints' | 'fieldChecklist' | 'fieldProject' | 'deletedOn'> = {
  title: 'fieldTitle',
  note: 'fieldNote',
  status: 'fieldStatus',
  assignee: 'fieldAssignee',
  due: 'fieldDue',
  priority: 'fieldPriority',
  points: 'fieldPoints',
  checklist: 'fieldChecklist',
  project: 'fieldProject',
  deleted: 'deletedOn',
};

const PRIORITY_WORDS: Record<Priority, 'priorityLow' | 'priorityNormal' | 'priorityHigh'> = {
  low: 'priorityLow',
  normal: 'priorityNormal',
  high: 'priorityHigh',
};

export function taskSheet(): TemplateResult {
  const state = getState();
  const creating = state.creating !== null;
  const task = state.open;
  const status = creating ? state.creating! : task?.status ?? '';

  return html`<div
    class="pj-overlay"
    @click=${(event: MouseEvent) => {
      if (event.target === event.currentTarget) closeTask();
    }}
  >
    <section class="pj-sheet" role="dialog" aria-modal="true" aria-label=${creating ? t('newTask') : task?.title ?? ''}>
      <header class="pj-sheet-head">
        <div class="pj-grow">
          <p class="pj-small pj-muted">${statusName(state.settings, status)}</p>
          <h2 class="pj-card-title">${creating ? t('newTask') : task?.title ?? ''}</h2>
        </div>
        <button class="pj-icon-btn" aria-label=${t('close')} title=${t('close')} @click=${closeTask}>
          ${icon('close', 18)}
        </button>
      </header>

      <div class="pj-sheet-body">${creating ? createForm(status) : task ? taskBody(task) : nothing}</div>
      ${creating ? createFoot(status) : task ? taskFoot(task) : nothing}
    </section>
  </div>`;
}

function patchDraft(patch: Partial<typeof EMPTY_DRAFT>): void {
  setState((state) => ({ draft: { ...state.draft, ...patch } }));
}

function createForm(status: string): TemplateResult {
  const state = getState();
  const draft = state.draft;

  return html`
    <div class="pj-grid">
      <label class="pj-label">
        ${t('title')}
        <input class="pj-input" .value=${draft.title} maxlength="200" @change=${(event: Event) => patchDraft({ title: (event.target as HTMLInputElement).value })} />
      </label>
      <label class="pj-label">
        ${t('project')}
        <select class="pj-select" @change=${(event: Event) => patchDraft({ project: (event.target as HTMLSelectElement).value })}>
          ${projectOptions(null)}
        </select>
      </label>
      ${state.settings.features.due
        ? html`<label class="pj-label">
            ${t('due')}
            <input class="pj-input" type="date" .value=${draft.due ?? ''} @change=${(event: Event) => patchDraft({ due: (event.target as HTMLInputElement).value })} />
          </label>`
        : nothing}
      <label class="pj-label">
        ${t('status')}
        <select class="pj-select" .value=${status} @change=${(event: Event) => setState({ creating: (event.target as HTMLSelectElement).value })}>
          ${state.settings.statuses.map((item) => html`<option value=${item.key} .selected=${item.key === status}>${item.name}</option>`)}
        </select>
      </label>
    </div>
    <label class="pj-label" style="margin-top:10px">
      ${t('note')}
      <textarea class="pj-textarea" .value=${draft.note} maxlength="4000" @change=${(event: Event) => patchDraft({ note: (event.target as HTMLTextAreaElement).value })}></textarea>
    </label>`;
}

function createFoot(status: string): TemplateResult {
  const draft = getState().draft;

  const submit = async () => {
    if (draft.title.trim() === '') {
      setState({ toast: { kind: 'error', text: t('requiredTitle') } });
      return;
    }

    const ok = await createTask({
      title: draft.title,
      status,
      note: draft.note,
      project: draft.project ?? null,
      due: draft.due ?? null,
    });

    if (ok) closeTask();
  };

  return html`<footer class="pj-sheet-foot">
    <button class="pj-btn-primary" @click=${submit}>${t('add')}</button>
    <button class="pj-btn-ghost" @click=${closeTask}>${t('cancel')}</button>
  </footer>`;
}

function taskBody(task: Task): TemplateResult {
  const state = getState();
  const settings = state.settings;
  const draft = state.draft;
  const people = assignees();

  const wordsChanged = draft.title !== task.title || draft.note !== task.note;

  return html`
    <div class="pj-grid">
      <label class="pj-label">
        ${t('status')}
        <select class="pj-select" .value=${task.status} @change=${(event: Event) => void setStatus(task, (event.target as HTMLSelectElement).value)}>
          ${settings.statuses.map((status) => html`<option value=${status.key} .selected=${status.key === task.status}>${status.name}</option>`)}
        </select>
      </label>

      <label class="pj-label">
        ${t('assignee')}
        <select class="pj-select" @change=${(event: Event) => void pickAssignee(task, (event.target as HTMLSelectElement).value)}>
          <option value="">${t('unassigned')}</option>
          ${state.me
            ? html`<option value=${String(state.me.id)} .selected=${task.assignee === state.me.id}>${`${state.me.username} (${t('me')})`}</option>`
            : nothing}
          ${people
            .filter((person) => person.id !== state.me?.id)
            .map((person) => html`<option value=${String(person.id)} .selected=${task.assignee === person.id}>${person.name}</option>`)}
        </select>
      </label>

      <label class="pj-label">
        ${t('project')}
        <select class="pj-select" @change=${(event: Event) => void setProject(task, (event.target as HTMLSelectElement).value || null)}>
          ${projectOptions(task.project)}
        </select>
      </label>

      ${settings.features.due
        ? html`<label class="pj-label">
            ${t('due')}
            <input class="pj-input" type="date" .value=${task.due ?? ''} @change=${(event: Event) => void setDue(task, (event.target as HTMLInputElement).value || null)} />
          </label>`
        : nothing}

      <label class="pj-label">
        ${t('priority')}
        <select class="pj-select" .value=${task.priority} @change=${(event: Event) => void setPriority(task, (event.target as HTMLSelectElement).value as Priority)}>
          ${(['low', 'normal', 'high'] as Priority[]).map(
            (priority) => html`<option value=${priority} .selected=${priority === task.priority}>${t(PRIORITY_WORDS[priority])}</option>`,
          )}
        </select>
      </label>

      ${settings.features.points
        ? html`<label class="pj-label">
            ${t('points')}
            <input class="pj-input" type="number" min="0" max="100" .value=${String(task.points)} @change=${(event: Event) => void setPoints(task, Number((event.target as HTMLInputElement).value))} />
          </label>`
        : nothing}
    </div>

    <div class="pj-sep"></div>

    <label class="pj-label">
      ${t('title')}
      <input class="pj-input" .value=${draft.title} maxlength="200" @change=${(event: Event) => patchDraft({ title: (event.target as HTMLInputElement).value })} />
    </label>
    <label class="pj-label" style="margin-top:8px">
      ${t('note')}
      <textarea class="pj-textarea" .value=${draft.note} maxlength="4000" @change=${(event: Event) => patchDraft({ note: (event.target as HTMLTextAreaElement).value })}></textarea>
    </label>
    <div class="pj-row" style="margin-top:8px">
      <button class="pj-btn" ?disabled=${!wordsChanged} @click=${() => void saveWords(task)}>${t('save')}</button>
    </div>

    ${settings.features.checklists ? checklistView(task) : nothing}
    ${settings.features.comments ? commentsView(task) : nothing}
    ${historyView(task)}
  `;
}

function saveWords(task: Task): void {
  const draft = getState().draft;
  void saveTaskWords(task, draft.title, draft.note);
}

function pickAssignee(task: Task, value: string): void {
  const state = getState();

  if (value === '') {
    void setAssignee(task, null, null);
    return;
  }

  const id = Number(value);
  const name = id === state.me?.id ? state.me.username : assignees().find((person) => person.id === id)?.name ?? `#${id}`;
  void setAssignee(task, id, name);
}

function taskFoot(task: Task): TemplateResult {
  const settings = getState().settings;

  return html`<footer class="pj-sheet-foot">
    ${settings.features.calendar && task.due
      ? html`<button class="pj-btn" @click=${() => void addToCalendar(task)}>${icon('calendar', 14)}${t('addToCalendar')}</button>`
      : nothing}
    <span class="pj-grow"></span>
    <button
      class="pj-btn-danger"
      @click=${() => removeTask(task)}
    >
      ${icon('trash', 14)}${getState().confirmDelete === task.key ? t('deleteConfirm') : t('deleteTask')}
    </button>
    <button class="pj-btn-ghost" @click=${closeTask}>${t('close')}</button>
  </footer>`;
}

function removeTask(task: Task): void {
  // Potok's frame may not show `confirm`, so the second press is the question.
  if (getState().confirmDelete !== task.key) {
    setState({ confirmDelete: task.key });
    setTimeout(() => {
      if (getState().confirmDelete === task.key) setState({ confirmDelete: null });
    }, 5000);
    return;
  }

  setState({ confirmDelete: null });
  void deleteTask(task).then((ok) => {
    if (ok) closeTask();
  });
}

function checklistView(task: Task): TemplateResult {
  const draft = getState().draft;

  return html`<div class="pj-sep"></div>
    <h3 class="pj-small" style="font-weight:700">${t('checklist')}</h3>
    <div class="pj-checklist">
      ${task.checklist.map(
        (item) => html`<div class="pj-checklist-row ${item.done ? 'done' : ''}">
          <input type="checkbox" .checked=${item.done} @change=${() => void toggleItem(task, item.id)} />
          <span class="pj-grow">${item.text}</span>
          <button class="pj-icon-btn" title=${t('delete')} aria-label=${t('delete')} @click=${() => void removeItem(task, item.id)}>
            ${icon('close', 12)}
          </button>
        </div>`,
      )}
    </div>
    <div class="pj-row" style="margin-top:6px">
      <input
        class="pj-input"
        placeholder=${t('addChecklist')}
        .value=${draft.item}
        maxlength="200"
        @change=${(event: Event) => patchDraft({ item: (event.target as HTMLInputElement).value })}
      />
      <button class="pj-btn" @click=${() => void addItemNow(task)}>${icon('plus', 14)}</button>
    </div>`;
}

function addItemNow(task: Task): void {
  const item = getState().draft.item;

  void addItem(task, item).then((ok) => {
    if (ok) patchDraft({ item: '' });
  });
}

function commentsView(task: Task): TemplateResult {
  const state = getState();
  const draft = state.draft;
  const list = comments(task.key);

  return html`<div class="pj-sep"></div>
    <h3 class="pj-small" style="font-weight:700">${t('comments')}</h3>
    ${list.length === 0 ? html`<p class="pj-small pj-muted">${t('emptyComments')}</p>` : nothing}
    ${list.map(
      (comment) => html`<div class="pj-comment">
        <div class="pj-comment-head">
          <span class="pj-comment-author">${comment.authorName ?? '—'}</span>
          ${state.manage || comment.author === state.me?.id
            ? html`<button class="pj-icon-btn" style="margin-left:auto" title=${t('delete')} aria-label=${t('delete')} @click=${() => void deleteComment(comment)}>
                ${icon('close', 12)}
              </button>`
            : nothing}
        </div>
        <div class="pj-comment-text">${comment.text}</div>
      </div>`,
    )}
    <div class="pj-row" style="margin-top:8px">
      <input
        class="pj-input"
        placeholder=${t('commentPlaceholder')}
        .value=${draft.comment}
        maxlength="2000"
        @change=${(event: Event) => patchDraft({ comment: (event.target as HTMLInputElement).value })}
      />
      <button class="pj-btn-primary" @click=${() => void sendComment(task)}>${t('send')}</button>
    </div>`;
}

function sendComment(task: Task): void {
  const text = getState().draft.comment;

  void addComment(task.key, text).then((ok) => {
    if (ok) patchDraft({ comment: '' });
  });
}

function historyView(task: Task): TemplateResult {
  const rows = revisions(task.key).slice().reverse();

  return html`<div class="pj-sep"></div>
    <h3 class="pj-small" style="font-weight:700">${t('history')}</h3>
    <ul class="pj-history">
      ${rows.map((row) => {
        const changes = changesOf(row);

        return html`<li>
          <b>${row.byName ?? '—'}</b>
          ${changes.length === 0
            ? html`<span>${t('createdOn')}</span>`
            : changes.map((change) => html`<span>${changeLine(change)}</span>`)}
        </li>`;
      })}
    </ul>`;
}

function changesOf(row: Task): Change[] {
  const all = revisions(row.key);
  const index = all.findIndex((item) => item.rev === row.rev);
  if (index <= 0) return [];

  return changesBetween(all[index - 1]!, all[index]!);
}

function changeLine(change: Change): string {
  const settings = getState().settings;
  const label = t(FIELD_WORDS[change.field]);

  if (change.field === 'deleted') return t('deletedOn');

  const show = (value: string): string => {
    switch (change.field) {
      case 'status':
        return value === '' ? '—' : statusName(settings, value);
      case 'priority':
        return value === '' ? '—' : t(PRIORITY_WORDS[value as Priority] ?? 'priorityNormal');
      case 'due':
        return isDay(value) ? formatDay(value, lang()) : '—';
      case 'project':
        return projectOf(value)?.name ?? '—';
      default:
        return value === '' ? '—' : value;
    }
  };

  return `${label}: ${show(change.from)} → ${show(change.to)}`;
}
