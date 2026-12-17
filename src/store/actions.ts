// Every change the app writes. Potok keeps values, so a change is a new value
// with the same key and `rev` one higher: nothing is edited in place, and the
// highest `rev` is the state.

import type { PotokConfig, PotokError, PotokEventAttrs } from '../potok';
import { COMMENTS, PROJECTS, TASKS, nextOrder, settingsFrom, toConfigData, type Settings } from '../model/config';
import { newId, newKey } from '../model/ids';
import { dueMoment, isDay } from '../model/format';
import { MAX_CHECK_ITEM, MAX_NOTE, MAX_TITLE, cleanTask } from '../model/task';
import type { Comment, Priority, Project, Task } from '../model/types';
import { refreshSoon } from './data';
import { said, word } from './errors';
import { getState, setState, toast } from './state';

function failed(reply: PotokError): void {
  toast(said(reply.error), 'error');
}

async function write<T extends object>(collection: string, data: T): Promise<boolean> {
  const reply = await window.potok.insertValue(data, { collection });
  if (!reply.ok) {
    failed(reply);
    return false;
  }

  refreshSoon(0);
  return true;
}

async function writeTask(task: Task, patch: Partial<Task>): Promise<boolean> {
  const next = cleanTask({ ...task, ...patch, rev: task.rev + 1, by: here(), byName: myName() }, task.status);
  const ok = await write(TASKS, next);

  if (ok && getState().open?.key === next.key) setState({ open: next });
  return ok;
}

const here = (): number | null => getState().me?.id ?? null;
const myName = (): string | null => getState().me?.username ?? null;

/** A new task at the end of its column, assigned to whoever adds it. */
export async function createTask(input: {
  title: string;
  status: string;
  project?: string | null;
  note?: string;
  due?: string | null;
  priority?: Priority;
}): Promise<boolean> {
  const key = newKey('t');
  const column = getState().tasks.filter((row) => row.status === input.status).map((row) => row.order);

  const task = cleanTask(
    {
      key,
      project: input.project ?? null,
      title: input.title.slice(0, MAX_TITLE),
      note: (input.note ?? '').slice(0, MAX_NOTE),
      status: input.status,
      assignee: here(),
      assigneeName: myName(),
      due: input.due ?? null,
      priority: input.priority ?? 'normal',
      order: nextOrder(column),
      by: here(),
      byName: myName(),
    },
    input.status,
  );

  return write(TASKS, task);
}

export function saveTaskWords(task: Task, title: string, note: string): Promise<boolean> {
  return writeTask(task, { title: title.slice(0, MAX_TITLE), note: note.slice(0, MAX_NOTE) });
}

export async function setStatus(task: Task, status: string): Promise<boolean> {
  const column = getState()
    .tasks.filter((row) => row.key !== task.key && row.status === status)
    .map((row) => row.order);

  return writeTask(task, { status, order: nextOrder(column) });
}

export function setAssignee(task: Task, assignee: number | null, name: string | null): Promise<boolean> {
  return writeTask(task, { assignee, assigneeName: name });
}

export function setDue(task: Task, due: string | null): Promise<boolean> {
  return writeTask(task, { due });
}

export function setPriority(task: Task, priority: Priority): Promise<boolean> {
  return writeTask(task, { priority });
}

export function setPoints(task: Task, points: number): Promise<boolean> {
  return writeTask(task, { points });
}

export function setProject(task: Task, project: string | null): Promise<boolean> {
  return writeTask(task, { project });
}

export function toggleItem(task: Task, itemId: string): Promise<boolean> {
  const checklist = task.checklist.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item));

  return writeTask(task, { checklist });
}

export function addItem(task: Task, text: string): Promise<boolean> {
  const item = text.trim().slice(0, MAX_CHECK_ITEM);
  if (item === '') return Promise.resolve(false);

  return writeTask(task, { checklist: [...task.checklist, { id: newId(6), text: item, done: false }] });
}

export function removeItem(task: Task, itemId: string): Promise<boolean> {
  return writeTask(task, { checklist: task.checklist.filter((item) => item.id !== itemId) });
}

export function deleteTask(task: Task): Promise<boolean> {
  return writeTask(task, { deleted: true });
}

export async function addComment(taskKey: string, text: string): Promise<boolean> {
  const body = text.trim().slice(0, 2000);
  if (body === '') {
    toast(word('commentEmpty'), 'error');
    return false;
  }

  const comment: Comment = {
    v: 1,
    key: newKey('c'),
    rev: 0,
    task: taskKey,
    text: body,
    author: here(),
    authorName: myName(),
    at: new Date().toISOString(),
  };
  return write(COMMENTS, comment);
}

export function deleteComment(comment: Comment): Promise<boolean> {
  return write(COMMENTS, { ...comment, rev: comment.rev + 1, deleted: true });
}

export async function saveProject(input: {
  key?: string;
  name: string;
  note?: string;
  lead?: number | null;
  leadName?: string | null;
  start?: string | null;
  due?: string | null;
}): Promise<boolean> {
  const name = input.name.trim().slice(0, 120);
  if (name === '') return false;

  const known = input.key ? getState().projects.find((row) => row.key === input.key) : undefined;
  const project: Project = {
    v: 1,
    key: known?.key ?? newKey('p'),
    rev: (known?.rev ?? 0) + 1,
    name,
    note: (input.note ?? known?.note ?? '').trim().slice(0, 2000),
    lead: input.lead ?? known?.lead ?? here(),
    leadName: input.leadName ?? known?.leadName ?? myName(),
    start: isDay(input.start) ? input.start : (known?.start ?? null),
    due: isDay(input.due) ? input.due : (known?.due ?? null),
    archived: known?.archived ?? false,
  };

  return write(PROJECTS, project);
}

export function setProjectArchived(project: Project, archived: boolean): Promise<boolean> {
  return write(PROJECTS, { ...project, rev: project.rev + 1, archived });
}

export async function saveSettings(settings: Settings): Promise<boolean> {
  const revision = getState().config?.revision ?? 0;
  const reply = await window.potok.saveConfig(toConfigData(settings), { revision });

  if (!reply.ok) {
    if (reply.error === 'conflict' && reply.current) {
      const config = reply.current as PotokConfig;
      setState({ config, settings: settingsFrom(config.data) });
    }

    failed(reply);
    return false;
  }

  setState({ config: reply.config, settings: settingsFrom(reply.config.data), status: 'ready' });
  toast(word('saved'));
  return true;
}

/** The task's due date in the group's calendar, with a reminder the day before. */
export async function addToCalendar(task: Task): Promise<boolean> {
  const startsAt = task.due ? dueMoment(task.due) : null;
  if (!startsAt) {
    toast(word('calendarNeedsDue'), 'error');
    return false;
  }

  const sdk = window.potok;
  if (typeof sdk?.saveEvent !== 'function') {
    toast(word('calendarFailed'), 'error');
    return false;
  }

  // A due date is a deadline: it ends when it starts. Potok reads the moment
  // with `DateTime.from_iso8601`, so it must carry an offset (`Z` from here).
  const event: PotokEventAttrs = {
    title: task.title.slice(0, 120),
    startsAt,
    endsAt: startsAt,
    description: task.note ? task.note.slice(0, 500) : null,
    reminders: [1440],
  };

  const reply = await sdk.saveEvent(`zadatak:${task.key}`, event).catch(() => null);
  if (!reply || !reply.ok) {
    const known = reply && (reply.error === 'not_a_member' || reply.error === 'forbidden' || reply.error === 'rate_limited');
    toast(known ? said(reply.error) : word('calendarFailed'), 'error');
    return false;
  }

  toast(word('calendarAdded'));
  return true;
}
