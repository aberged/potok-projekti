// The screen lives in the address. In potok the app is a frame, so it also
// tells the page (`linkPage`) and follows what the page says (Back, a link);
// an older copy without those calls leaves the app working, just without them.

import { parseRoute, parseRoutePage, routePage, routeSearch, type Route, type Screen } from '../model/route';
import { liveTasks } from '../model/task';
import { EMPTY_DRAFT, getState, setState } from './state';

// The page owns the screen's address when it has `linkPage`; the app's own
// history is only for a page that runs it on its own.
function tellPage(route: Route, push: boolean): boolean {
  const sdk = window.potok;
  if (typeof sdk?.linkPage !== 'function') return false;

  try {
    void sdk.linkPage(routePage(route), { push })?.catch(() => {});
    return true;
  } catch {
    // An older Potok: the address stays the app's own.
    return false;
  }
}

// In Potok's sandboxed frame the document has an opaque origin (`about:srcdoc`)
// and the browser refuses every history write with a URL.
function writeOwnAddress(search: string, push: boolean): void {
  if (search === location.search || location.origin === 'null') return;

  try {
    history[push ? 'pushState' : 'replaceState']({}, '', `${location.pathname}${search}`);
  } catch {
    // A frame that may not write its address: there is only the page's `linkPage`.
  }
}

function write(route: Route, push: boolean): void {
  setState({ route });

  if (tellPage(route, push)) return;

  writeOwnAddress(routeSearch(route), push);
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
        if (reply.ok && reply.page) setState({ route: parseRoutePage(reply.page) });
      })
      .catch(() => {});
  }

  if (typeof sdk?.onLinkedPageChange === 'function') {
    sdk.onLinkedPageChange((change) => {
      setState({ route: parseRoutePage(change.page) });
    });
  }
}
