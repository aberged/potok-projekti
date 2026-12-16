// One state for the whole app: the views render it, the actions change it, and
// every change renders again. Small enough that a board redraw is cheap.

import type { PotokConfig, PotokLiveProfile, PotokProfile, PotokRole } from '../potok';
import { DEFAULT_SETTINGS, type Settings } from '../model/config';
import { HOME, type Route } from '../model/route';
import type { Comment, Project, Task } from '../model/types';

export type Status = 'loading' | 'ready' | 'setup' | 'guest' | 'error';

export type Toast = { kind: 'ok' | 'error'; text: string };

export type Draft = {
  for: string | null;
  title: string;
  note: string;
  project: string | null;
  due: string | null;
  item: string;
  comment: string;
};

export const EMPTY_DRAFT: Draft = { for: null, title: '', note: '', project: null, due: null, item: '', comment: '' };

export type State = {
  status: Status;
  error: string | null;
  toast: Toast | null;
  me: PotokProfile | null;
  manage: boolean;
  limitedRead: boolean;
  settings: Settings;
  config: PotokConfig | null;
  roles: PotokRole[];
  tasks: Task[];
  projects: Project[];
  comments: Comment[];
  route: Route;
  presence: PotokLiveProfile[];
  /** The task the sheet shows, and its unsaved words. */
  open: Task | null;
  draft: Draft;
  /** A new task the sheet is making, in this column. */
  creating: string | null;
  /** The task whose Delete was pressed once, waiting for the second press. */
  confirmDelete: string | null;
  saving: boolean;
};

const initial: State = {
  status: 'loading',
  error: null,
  toast: null,
  me: null,
  manage: false,
  limitedRead: false,
  settings: DEFAULT_SETTINGS,
  config: null,
  roles: [],
  tasks: [],
  projects: [],
  comments: [],
  route: HOME,
  presence: [],
  open: null,
  draft: EMPTY_DRAFT,
  creating: null,
  confirmDelete: null,
  saving: false,
};

let state: State = initial;
const listeners = new Set<() => void>();

export function getState(): State {
  return state;
}

export function setState(patch: Partial<State> | ((current: State) => Partial<State>)): void {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  for (const listener of listeners) listener();
}

export function onChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

export function toast(text: string, kind: Toast['kind'] = 'ok'): void {
  setState({ toast: { kind, text } });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => setState({ toast: null }), 4000);
}

export function resetDraft(): void {
  setState({ draft: EMPTY_DRAFT });
}
