// Everything the app reads: the config, the roles, and the three collections.
// Potok pages values by 200, so a board is read page by page, up to a cap that
// keeps a big board from taking forever.

import type { PotokError } from '../potok';
import { COLLECTIONS, COMMENTS, PROJECTS, TASKS, settingsFrom } from '../model/config';
import { liveTasks } from '../model/task';
import type { Comment, Project, Task } from '../model/types';
import { said } from './errors';
import { getState, setState } from './state';

const PAGE = 200;
const MAX_ROWS = 3000;

async function listAll<T extends object>(collection: string): Promise<T[]> {
  const rows: T[] = [];
  let offset = 0;

  for (;;) {
    const reply = await window.potok.listValues<T>({ collection, limit: PAGE, offset });
    if (!reply.ok) throw reply;

    // A collection row wraps the value in `data`; the app keeps the value.
    for (const row of reply.values) {
      // The row's id stays beside the value: among two writes of one revision,
      // the newer row is the state.
      if (row.data !== null) rows.push({ ...row.data, id: row.id });
    }
    offset += reply.values.length;

    if (!reply.has_more || reply.values.length === 0 || rows.length >= MAX_ROWS) break;
  }

  return rows;
}

let refreshTimer: ReturnType<typeof setTimeout> | undefined;

/** The board catches up a moment after a change, its own or someone else's. */
export function refreshSoon(delay = 300): void {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => void refresh(), delay);
}

export async function refresh(): Promise<void> {
  try {
    const [tasks, projects, comments] = await Promise.all([
      listAll<Task>(TASKS),
      listAll<Project>(PROJECTS),
      listAll<Comment>(COMMENTS),
    ]);

    setState({ tasks, projects, comments });

    const live = liveTasks(tasks);
    const open = getState().open;
    if (open) setState({ open: live.find((row) => row.key === open.key) ?? null });

    // A link that names a task opens it, once the tasks are read.
    const wanted = getState().route.task;
    if (wanted && !getState().open) {
      const found = live.find((row) => row.key === wanted);
      if (found) {
        setState({
          open: found,
          draft: {
            for: found.key,
            title: found.title,
            note: found.note,
            project: found.project,
            due: found.due,
            item: '',
            comment: '',
          },
        });
      }
    }
  } catch (error) {
    const reply = error as PotokError;
    if (reply && typeof reply === 'object' && 'error' in reply) setState({ toast: { kind: 'error', text: said(reply.error) } });
  }
}

async function joinLive(): Promise<void> {
  try {
    const reply = await window.potok.joinLive();
    if (!reply.ok) return;

    setState({ presence: reply.profiles });
    window.potok.onPresence((profiles) => setState({ presence: profiles }));
  } catch {
    // The live room is a nicety: without it the board still works.
  }
}

export async function boot(): Promise<void> {
  try {
    const me = await window.potok.getCurrentProfile();
    setState({ me });

    const reply = await window.potok.getConfig();
    if (!reply.ok) {
      if (reply.error === 'not_a_member') {
        setState({ status: 'guest' });
        return;
      }

      setState({ status: 'error', error: said(reply.error) });
      return;
    }

    const rules = reply.config?.data.rules ?? {};
    const ruled = COLLECTIONS.every((name) => Boolean(rules[name]));
    const limited = COLLECTIONS.some((name) => reply.caps[name]?.read === 'own');

    setState({
      manage: reply.manage,
      limitedRead: limited,
      config: reply.config,
      settings: settingsFrom(reply.config?.data),
    });

    const roles = await window.potok.listRoles();
    if (roles.ok) setState({ roles: roles.roles });

    await refresh();
    setState({ status: ruled ? 'ready' : 'setup' });

    if (typeof window.potok.onValues === 'function') window.potok.onValues(() => refreshSoon());
    if (getState().settings.features.presence) await joinLive();

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refreshSoon(0);
    });
  } catch (error) {
    console.error('potok-projekti: boot failed', error);
    setState({ status: 'error', error: said('disconnected') });
  }
}
