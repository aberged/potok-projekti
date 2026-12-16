// The board's settings, kept in Potok's config (one value only editors save):
// its name, the columns, what it has, and who may write and read. The rules of
// the three collections come from the roles chosen here, so Potok checks every
// write against them.

import type { PotokConfigData, PotokRule } from '../potok';
import { newId } from './ids';
import { TONES, type Tone } from './types';

export const TASKS = 'zadaci';
export const PROJECTS = 'projekti';
export const COMMENTS = 'komentari';

export const COLLECTIONS = [TASKS, PROJECTS, COMMENTS];

export type StatusDef = {
  key: string;
  /** The editor's own words: they are not translated after the board is made. */
  name: string;
  tone: Tone;
  /** The column a task counts as finished in. */
  done: boolean;
};

export type Features = {
  comments: boolean;
  checklists: boolean;
  due: boolean;
  points: boolean;
  calendar: boolean;
  presence: boolean;
};

export const FEATURES: (keyof Features)[] = ['comments', 'checklists', 'due', 'points', 'calendar', 'presence'];

export type Settings = {
  name: string;
  statuses: StatusDef[];
  features: Features;
  /** Role keys that may write; `everyone` is every member. */
  write: string[];
  /** Role keys that read every task; the others read only their own. */
  read: string[];
};

export const DEFAULT_STATUSES: StatusDef[] = [
  { key: 's.todo', name: 'Za rad', tone: 'neutral', done: false },
  { key: 's.doing', name: 'U radu', tone: 'info', done: false },
  { key: 's.done', name: 'Gotovo', tone: 'success', done: true },
];

export const DEFAULT_SETTINGS: Settings = {
  name: 'Projekti',
  statuses: DEFAULT_STATUSES,
  features: { comments: true, checklists: true, due: true, points: false, calendar: true, presence: true },
  write: ['everyone'],
  read: ['everyone'],
};

export function newStatus(name: string, tone: Tone = 'neutral'): StatusDef {
  return { key: `s.${newId(5)}`, name: name.trim().slice(0, 40), tone, done: false };
}

const text = (value: unknown, fallback: string, max = 80): string =>
  typeof value === 'string' && value.trim() !== '' ? value.trim().slice(0, max) : fallback;

const tones = (value: unknown): Tone => (TONES.includes(value as Tone) ? (value as Tone) : 'neutral');

const roleList = (value: unknown, fallback: string[]): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((key): key is string => typeof key === 'string' && key !== ''))] : fallback;

function readStatuses(value: unknown): StatusDef[] {
  if (!Array.isArray(value)) return DEFAULT_STATUSES;

  const seen = new Set<string>();
  const statuses: StatusDef[] = [];

  for (const item of value) {
    if (!item || typeof item !== 'object') continue;

    const row = item as Record<string, unknown>;
    const key = text(row.key, '', 24);
    if (key === '' || seen.has(key)) continue;

    seen.add(key);
    statuses.push({ key, name: text(row.name, key, 40), tone: tones(row.tone), done: row.done === true });
  }

  return statuses.length > 0 ? statuses : DEFAULT_STATUSES;
}

/** What an app reads from the config: its own settings, or the defaults. */
export function settingsFrom(data: PotokConfigData | null | undefined): Settings {
  if (!data) return DEFAULT_SETTINGS;

  const features = (data.features ?? {}) as Partial<Record<keyof Features, unknown>>;

  return {
    name: text(data.name, DEFAULT_SETTINGS.name, 60),
    statuses: readStatuses(data.statuses),
    features: {
      comments: features.comments !== false,
      checklists: features.checklists !== false,
      due: features.due !== false,
      points: features.points === true,
      calendar: features.calendar !== false,
      presence: features.presence !== false,
    },
    write: roleList(data.write, DEFAULT_SETTINGS.write),
    read: roleList(data.read, DEFAULT_SETTINGS.read),
  };
}

/** One rule for all three collections: whoever writes may add, editors delete. */
export function rulesFor(settings: Settings): Record<string, PotokRule> {
  const rule: PotokRule = { write: settings.write, read: settings.read, edit_own: true };

  return { [TASKS]: rule, [PROJECTS]: rule, [COMMENTS]: rule };
}

export function toConfigData(settings: Settings): PotokConfigData {
  return {
    v: 1,
    name: settings.name.trim().slice(0, 60),
    statuses: settings.statuses.map((status, index) => ({ ...status, position: index })),
    features: { ...settings.features },
    write: settings.write,
    read: settings.read,
    rules: rulesFor(settings),
  };
}

export type Problem = 'noColumns' | 'columnName' | 'duplicateColumn' | 'noWriters';

export function problems(settings: Settings): Problem[] {
  const found: Problem[] = [];

  if (settings.statuses.length === 0) found.push('noColumns');
  if (settings.statuses.some((status) => status.name.trim() === '')) found.push('columnName');

  const names = settings.statuses.map((status) => status.name.trim().toLocaleLowerCase('sr'));
  if (new Set(names).size !== names.length) found.push('duplicateColumn');

  if (settings.write.length === 0) found.push('noWriters');

  return found;
}

export function statusOf(settings: Settings, key: string): StatusDef | undefined {
  return settings.statuses.find((status) => status.key === key);
}

export function statusName(settings: Settings, key: string): string {
  return statusOf(settings, key)?.name ?? key;
}

export function isDoneStatus(settings: Settings, key: string): boolean {
  return statusOf(settings, key)?.done === true;
}

/** The first column: where a new task goes when no column was named. */
export function firstStatus(settings: Settings): StatusDef {
  return settings.statuses[0] ?? DEFAULT_STATUSES[0]!;
}

/** The next free position in a column, in tens, so a card can be put between two. */
export function nextOrder(orders: number[]): number {
  return orders.length === 0 ? 10 : Math.max(...orders) + 10;
}
