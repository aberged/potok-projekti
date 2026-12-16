// The same tasks as a list: easier to scan by due date, project and person.

import { html, nothing, type TemplateResult } from 'lit-html';
import { filterTasks } from '../model/board';
import { today } from '../model/format';
import { tasks } from '../store/select';
import { openTask } from '../store/route';
import { getState } from '../store/state';
import { filterOf } from './board';
import { avatar, dueText, emptyBox, t } from './common';
import { projectOf } from '../store/select';
import { statusName } from '../model/config';

export function listView(): TemplateResult {
  const state = getState();
  const visible = filterTasks(tasks(), filterOf(), state.me?.id ?? null, today(), state.settings);

  if (visible.length === 0) return emptyBox(t('emptyList'));

  return html`<div class="pj-card" style="padding:0;overflow-x:auto">
    <table class="pj-table">
      <thead>
        <tr>
          <th>${t('title')}</th>
          <th>${t('project')}</th>
          <th>${t('status')}</th>
          <th>${t('assignee')}</th>
          <th>${t('due')}</th>
        </tr>
      </thead>
      <tbody>
        ${visible.map((task) => {
          const project = projectOf(task.project);

          return html`<tr
            class="clickable"
            tabindex="0"
            @click=${() => openTask(task.key)}
            @keydown=${(event: KeyboardEvent) => {
              if (event.key === 'Enter') openTask(task.key);
            }}
          >
            <td class="pj-title-cell">${task.title}</td>
            <td>${project ? project.name : t('noProject')}</td>
            <td>${statusName(state.settings, task.status)}</td>
            <td>
              ${task.assignee !== null
                ? html`<span class="pj-row">${avatar(task.assigneeName ?? `#${task.assignee}`)}
                    <span>${task.assigneeName ?? `#${task.assignee}`}</span></span>`
                : html`<span class="pj-muted">${t('unassigned')}</span>`}
            </td>
            <td>${state.settings.features.due ? dueText(task.due) : nothing}</td>
          </tr>`;
        })}
      </tbody>
    </table>
  </div>`;
}
