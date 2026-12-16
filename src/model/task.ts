// Tasks: what a value holds, which value is the state, and what a form may
// send. Everything here is pure so that the store and the views share it.

import { isDay } from './format';
import { isKey, newId } from './ids';
import { PRIORITIES, type ChecklistItem, type Comment, type Project, type Task, type WithKey } from './types';

export const MAX_TITLE = 200;
export const MAX_NOTE = 4000;
export const MAX_CHECKLIST = 30;
export const MAX_CHECK_ITEM = 200;
export const MAX_POINTS = 100;

/** The state of each key: the value with the highest `rev`, the later one on a tie. */
export function latestByKey<T extends WithKey>(rows: Iterable<T>): Map<string, T> {
  const latest = new Map<string, T>();

  for (const row of rows) {
    const known = latest.get(row.key);
    // Two devices can write the same revision; Potok's row id says which came
    // later. Without ids (a test, or an old value) the first one wins.
    const newer = row.rev > (known?.rev ?? -1) || (row.rev === known?.rev && (row.id ?? -1) > (known?.id ?? -1));
    if (!known || newer) latest.set(row.key, row);
  }

  return latest;
}

/** The latest value of every key that is not a tombstone. */
export function live<T extends WithKey & { deleted?: boolean }>(rows: Iterable<T>): T[] {
  return [...latestByKey(rows).values()].filter((row) => !row.deleted);
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'sr'));
}

export function liveTasks(rows: Task[]): Task[] {
  return sortTasks(live(rows));
}

export function liveProjects(rows: Project[]): Project[] {
  return live(rows).sort((a, b) => a.name.localeCompare(b.name, 'sr'));
}

export function liveComments(rows: Comment[], task?: string): Comment[] {
  return live(rows)
    .filter((row) => task === undefined || row.task === task)
    .sort((a, b) => (a.at ?? '').localeCompare(b.at ?? '') || a.key.localeCompare(b.key));
}

export function taskProblem(task: { title: string }): 'requiredTitle' | null {
  return task.title.trim() === '' ? 'requiredTitle' : null;
}

type TaskInput = Partial<Omit<Task, 'v' | 'key'>> & Pick<Task, 'key'>;

/** What a form sends: trimmed, capped, and with a status when none was given. */
export function cleanTask(input: TaskInput, status: string): Task {
  const checklist = (input.checklist ?? []).slice(0, MAX_CHECKLIST).map((item) => cleanItem(item));
  const priority = input.priority && PRIORITIES.includes(input.priority) ? input.priority : 'normal';

  return {
    v: 1,
    key: input.key,
    rev: Math.max(0, Math.trunc(input.rev ?? 0)),
    project: input.project && isKey(input.project, 'p') ? input.project : null,
    title: (input.title ?? '').trim().slice(0, MAX_TITLE),
    note: (input.note ?? '').trim().slice(0, MAX_NOTE),
    status: (input.status ?? status).trim() || status,
    assignee: typeof input.assignee === 'number' ? input.assignee : null,
    assigneeName: input.assigneeName ? input.assigneeName.slice(0, 60) : null,
    due: isDay(input.due) ? input.due : null,
    priority,
    points: Math.max(0, Math.min(MAX_POINTS, Math.trunc(input.points ?? 0))),
    order: Number.isFinite(input.order) ? Number(input.order) : 0,
    checklist,
    by: typeof input.by === 'number' ? input.by : null,
    byName: input.byName ? input.byName.slice(0, 60) : null,
    ...(input.deleted ? { deleted: true } : {}),
  };
}

function cleanItem(item: ChecklistItem): ChecklistItem {
  return {
    id: item.id && /^[a-z0-9]{3,16}$/.test(item.id) ? item.id : newId(6),
    text: item.text.trim().slice(0, MAX_CHECK_ITEM),
    done: item.done === true,
  };
}

/** A checklist item's id: short, and only what a value may carry. */
export function newItemId(): string {
  return newId(6);
}

export function emptyTask(key: string, status: string, order = 0): Task {
  return cleanTask({ key, rev: 0, order }, status);
}

export function checklistProgress(task: Task): { done: number; total: number } {
  return { done: task.checklist.filter((item) => item.done).length, total: task.checklist.length };
}
