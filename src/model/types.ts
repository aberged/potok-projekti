// What the app keeps in Potok: three collections of values, each value a JSON
// object. A value is never changed in place unless its author may edit it, so
// the state of a task is the value of its key with the highest `rev`.

export type Tone = 'neutral' | 'info' | 'progress' | 'success' | 'warning' | 'error';
export const TONES: Tone[] = ['neutral', 'info', 'progress', 'success', 'warning', 'error'];

export type Priority = 'low' | 'normal' | 'high';
export const PRIORITIES: Priority[] = ['low', 'normal', 'high'];

export type ChecklistItem = { id: string; text: string; done: boolean };

export type Task = {
  v: 1;
  key: string;
  rev: number;
  /** Potok's row id, while read; not written back. */
  id?: number;
  project: string | null;
  title: string;
  note: string;
  status: string;
  /** A profile id, as Potok tells it: the same person in every viewer's app. */
  assignee: number | null;
  /** What the viewer saw of that person, for the board's avatar and words. */
  assigneeName: string | null;
  due: string | null;
  priority: Priority;
  points: number;
  /** Position in its column: lower first. */
  order: number;
  checklist: ChecklistItem[];
  /** Who wrote this value: the history's author. */
  by: number | null;
  byName: string | null;
  deleted?: boolean;
};

export type Project = {
  v: 1;
  key: string;
  rev: number;
  /** Potok's row id, while read; not written back. */
  id?: number;
  name: string;
  note: string;
  lead: number | null;
  leadName: string | null;
  start: string | null;
  due: string | null;
  archived: boolean;
  deleted?: boolean;
};

export type Comment = {
  v: 1;
  key: string;
  rev: number;
  /** Potok's row id, while read; not written back. */
  id?: number;
  task: string;
  text: string;
  author: number | null;
  authorName: string | null;
  /** ISO 8601: comments read in the order people wrote them. */
  at: string;
  deleted?: boolean;
};

export type WithKey = { key: string; rev: number; /** Potok's row id, while it is read: a newer row wins a revision tie. */ id?: number };
