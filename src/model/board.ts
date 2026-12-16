// The board as the viewer sees it: which tasks pass the filters, how they fall
// into columns, and what the numbers on top say.

import { firstStatus, isDoneStatus, statusOf, type Settings, type StatusDef } from './config';
import { gap } from './format';
import type { Task } from './types';

export type AssigneeFilter = number | 'me' | null;

export type Filter = {
  project: string | null;
  assignee: AssigneeFilter;
  q: string;
  mine: boolean;
  overdue: boolean;
};

export const EMPTY_FILTER: Filter = { project: null, assignee: null, q: '', mine: false, overdue: false };

export function isOverdue(task: Task, settings: Settings, day: string): boolean {
  if (isDoneStatus(settings, task.status) || task.due === null) return false;

  const days = gap(task.due, day);
  return days !== null && days < 0;
}

export function matches(task: Task, filter: Filter, meId: number | null, day: string, settings: Settings): boolean {
  if (filter.project !== null && task.project !== filter.project) return false;
  if (filter.mine && (meId === null || task.assignee !== meId)) return false;
  if (filter.assignee !== null) {
    const wanted = filter.assignee === 'me' ? meId : filter.assignee;
    if (wanted === null || task.assignee !== wanted) return false;
  }
  if (filter.overdue && !isOverdue(task, settings, day)) return false;

  const q = filter.q.trim().toLocaleLowerCase('sr');
  if (q !== '') {
    const haystack = `${task.title} ${task.note}`.toLocaleLowerCase('sr');
    if (!haystack.includes(q)) return false;
  }

  return true;
}

export function filterTasks(tasks: Task[], filter: Filter, meId: number | null, day: string, settings: Settings): Task[] {
  return tasks.filter((task) => matches(task, filter, meId, day, settings));
}

/** The tasks of each column, in the order of the settings; an unknown status goes last. */
export function groupBoard(tasks: Task[], settings: Settings): { status: StatusDef; tasks: Task[] }[] {
  const known = settings.statuses.map((status) => ({
    status,
    tasks: tasks.filter((task) => task.status === status.key),
  }));

  const orphans = tasks.filter((task) => statusOf(settings, task.status) === undefined);
  if (orphans.length > 0) {
    known.push({ status: { key: firstStatus(settings).key, name: '—', tone: 'neutral', done: false }, tasks: orphans });
  }

  return known;
}

export function counts(tasks: Task[], settings: Settings, day: string) {
  const done = tasks.filter((task) => isDoneStatus(settings, task.status)).length;

  return {
    total: tasks.length,
    done,
    open: tasks.length - done,
    overdue: tasks.filter((task) => isOverdue(task, settings, day)).length,
  };
}

export function projectProgress(tasks: Task[], settings: Settings, projectKey: string) {
  const mine = tasks.filter((task) => task.project === projectKey);
  const done = mine.filter((task) => isDoneStatus(settings, task.status)).length;

  return { done, total: mine.length };
}

/** The next column, and the one before, for the keyboard's move buttons. */
export function neighbour(settings: Settings, status: string, step: 1 | -1): StatusDef | undefined {
  const index = settings.statuses.findIndex((item) => item.key === status);
  if (index < 0) return undefined;

  return settings.statuses[index + step];
}
