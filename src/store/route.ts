// The screen lives in the address. In potok the app is a frame, so it also
// tells the page (`linkPage`) and follows what the page says (Back, a link);
// an older copy without those calls leaves the app working, just without them.

import { HOME, parseRoute, routeSearch, type Route, type Screen } from '../model/route';
import { liveTasks } from '../model/task';
import { EMPTY_DRAFT, getState, setState } from './state';

function tellPage(route: Route, push: boolean): void {
  const sdk = window.potok;
  if (typeof sdk?.linkPage !== 'function') return;

  const search = routeSearch(route);
  const page = search === '' ? null : search.slice(1);

  try {
    void sdk.linkPage(page, { push })?.catch(() => {});
  } catch {
    // An older Potok: the address stays the app's own.
  }
}

function write(route: Route, push: boolean): void {
  setState({ route });

  const search = routeSearch(route);
  if (search !== location.search) {
    const method = push ? 'pushState' : 'replaceState';
    history[method]({}, '', `${location.pathname}${search}`);
  }

  tellPage(route, push);
}

export function navigate(patch: Partial<Route>, push = true): void {
  const current = getState().route;
  const next: Route = { ...current, ...patch };

  // A sheet belongs to the screen it was opened on.
  if (next.screen !== current.screen && patch.task === undefined) next.task = null;

  write(next, push);
}

export function go(screen: Screen, push = true): void {
  navigate({ screen, task: null }, push);
}

export function openTask(key: string): void {
  const task = liveTasks(getState().tasks).find((item) => item.key === key);

  setState({
    open: task ?? null,
    creating: null,
    draft: { ...EMPTY_DRAFT, for: key, title: task?.title ?? '', note: task?.note ?? '' },
  });
  navigate({ task: key }, true);
}

export function closeTask(): void {
  setState({ open: null, creating: null, draft: EMPTY_DRAFT });
  navigate({ task: null }, false);
}

export function startRouting(): void {
  addEventListener('popstate', () => setState({ route: parseRoute(location.search) }));

  const sdk = window.potok;

  if (typeof sdk?.getLinkedPage === 'function') {
    void sdk
      .getLinkedPage()
      .then((reply) => {
        if (reply.ok && reply.page) setState({ route: parseRoute(`?${reply.page}`) });
      })
      .catch(() => {});
  }

  if (typeof sdk?.onLinkedPageChange === 'function') {
    sdk.onLinkedPageChange((change) => {
      setState({ route: change.page ? parseRoute(`?${change.page}`) : HOME });
    });
  }
}
