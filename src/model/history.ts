// A task's history comes for free: Potok keeps every value, and each change of
// a task is a new value with a higher `rev`. The app only has to say what
// differs between two of them.

import { checklistProgress } from './task';
import type { Task, WithKey } from './types';

export type Field =
  | 'title'
  | 'note'
  | 'status'
  | 'assignee'
  | 'due'
  | 'priority'
  | 'points'
  | 'checklist'
  | 'project'
  | 'deleted';

export type Change = { field: Field; from: string; to: string };

export function revisionsOf<T extends WithKey>(rows: T[], key: string): T[] {
  return rows.filter((row) => row.key === key).sort((a, b) => a.rev - b.rev);
}

const said = (value: unknown): string => (value === null || value === undefined ? '' : String(value));

function one<T>(field: Field, from: T, to: T, show: (value: T) => string = said): Change[] {
  return show(from) === show(to) ? [] : [{ field, from: show(from), to: show(to) }];
}

const check = (task: Task): string => {
  const { done, total } = checklistProgress(task);
  return `${done}/${total}`;
};

/** What changed from one value of a task to the next. */
export function changesBetween(before: Task, after: Task): Change[] {
  return [
    ...one('title', before.title, after.title),
    ...one('note', before.note, after.note),
    ...one('status', before.status, after.status),
    ...one('assignee', before.assignee, after.assignee, (value) => said(value)),
    ...one('due', before.due, after.due),
    ...one('priority', before.priority, after.priority),
    ...one('points', before.points, after.points),
    ...one('checklist', before, after, check),
    ...one('project', before.project, after.project),
    ...one('deleted', before.deleted === true, after.deleted === true, (value) => (value ? 'yes' : 'no')),
  ];
}

export type Revision = { rev: number; task: Task; changes: Change[] };

/** Every change of a task, oldest first; the first revision has no changes. */
export function taskHistory(rows: Task[], key: string): Revision[] {
  const revisions = revisionsOf(rows, key);

  return revisions.map((task, index) => ({
    rev: task.rev,
    task,
    changes: index === 0 ? [] : changesBetween(revisions[index - 1]!, task),
  }));
}
