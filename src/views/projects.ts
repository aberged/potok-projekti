// Projects: what the tasks add up to, with a bar of how far each got.

import { html, nothing, type TemplateResult } from 'lit-html';
import { projectProgress } from '../model/board';
import { today } from '../model/format';
import { projects, tasks } from '../store/select';
import { saveProject, setProjectArchived } from '../store/actions';
import { getState } from '../store/state';
import { avatar, dueText, emptyBox, icon, t } from './common';

export function projectsView(): TemplateResult {
  const state = getState();
  const all = projects();

  return html`
    ${all.length === 0 ? emptyBox(t('emptyProjects')) : nothing}
    ${all.map((project) => {
      const { done, total } = projectProgress(tasks(), state.settings, project.key);
      const share = total === 0 ? 0 : Math.round((done / total) * 100);

      return html`<article class="pj-card ${project.archived ? 'pj-off' : ''}">
        <div class="pj-row pj-row-wrap">
          <div class="pj-grow">
            <h2 class="pj-card-title">${project.name}</h2>
            <p class="pj-small pj-muted">
              ${t('progressOf', { done, total })} · ${t('projectTasks', { n: total })}
              ${project.due ? html` · ${dueText(project.due)}` : nothing}
            </p>
          </div>
          ${project.lead !== null ? avatar(project.leadName ?? `#${project.lead}`) : nothing}
          ${state.manage || project.lead === state.me?.id
            ? html`<button class="pj-btn-ghost pj-small" @click=${() => void setProjectArchived(project, !project.archived)}>
                ${t(project.archived ? 'unarchiveProject' : 'archiveProject')}
              </button>`
            : nothing}
        </div>
        ${project.note ? html`<p class="pj-small">${project.note}</p>` : nothing}
        <div class="pj-progress" style="margin-top:10px" role="img" aria-label=${`${share}%`}>
          <div class="pj-progress-bar" style=${`width:${share}%`}></div>
        </div>
      </article>`;
    })}

    <form class="pj-card" style="margin-top:12px" @submit=${newProject}>
      <h2 class="pj-card-title">${t('newProject')}</h2>
      <div class="pj-grid" style="margin-top:8px">
        <label class="pj-label"
          >${t('projectName')}
          <input class="pj-input" name="name" maxlength="120" required />
        </label>
        <label class="pj-label"
          >${t('projectDue')}
          <input class="pj-input" type="date" name="due" value=${today()} />
        </label>
      </div>
      <div class="pj-row" style="margin-top:10px">
        <button class="pj-btn-primary" type="submit">${icon('plus', 14)}${t('addProject')}</button>
      </div>
    </form>
  `;
}

function newProject(event: SubmitEvent): void {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const data = new FormData(form);
  const name = String(data.get('name') ?? '').trim();
  const due = String(data.get('due') ?? '').trim();

  if (name === '') return;

  void saveProject({ name, due: due === '' ? null : due }).then((ok) => {
    if (ok) form.reset();
  });
}
