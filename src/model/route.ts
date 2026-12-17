// The screen stands in the address, so a reload, a link and Back land on the
// same place. `?page=`, `?p=` for a project, `?t=` for an open task.
// In Potok the page keeps the screen as a path under `?page=`: `/list?p=…`.

export type Screen = 'board' | 'list' | 'projects' | 'settings';

export const SCREENS: Screen[] = ['board', 'list', 'projects', 'settings'];

export type Route = {
  screen: Screen;
  project: string | null;
  task: string | null;
  mine: boolean;
  overdue: boolean;
  q: string;
};

export const HOME: Route = { screen: 'board', project: null, task: null, mine: false, overdue: false, q: '' };

function routeFromParams(params: URLSearchParams): Route {
  const page = params.get('page');
  const project = params.get('p');
  const task = params.get('t');

  return {
    screen: SCREENS.includes(page as Screen) ? (page as Screen) : 'board',
    project: project && /^p\.[a-z0-9]{3,}$/.test(project) ? project : null,
    task: task && /^t\.[a-z0-9]{3,}$/.test(task) ? task : null,
    mine: params.get('mine') === '1',
    overdue: params.get('late') === '1',
    q: (params.get('q') ?? '').slice(0, 80),
  };
}

/** Reads the page as Potok's page holds it: `/list?p=…`, or an older `page=list&…` value. */
export function parseRoutePage(page: string | null): Route {
  if (!page) return HOME;
  if (!page.startsWith('/')) return parseRoute(`?${page}`);

  const cut = page.indexOf('?');
  const screen = page.slice(1, cut < 0 ? undefined : cut);
  const query = cut < 0 ? '' : page.slice(cut + 1);

  return {
    ...routeFromParams(new URLSearchParams(query)),
    screen: SCREENS.includes(screen as Screen) ? (screen as Screen) : HOME.screen,
  };
}

export function parseRoute(search: string): Route {
  const page = new URLSearchParams(search).get('page');
  if (page && page.startsWith('/')) return parseRoutePage(page);
  return routeFromParams(new URLSearchParams(search));
}

export function routeSearch(route: Route): string {
  const params = new URLSearchParams();

  if (route.screen !== HOME.screen) params.set('page', route.screen);
  if (route.project) params.set('p', route.project);
  if (route.task) params.set('t', route.task);
  if (route.mine) params.set('mine', '1');
  if (route.overdue) params.set('late', '1');
  if (route.q.trim() !== '') params.set('q', route.q.trim());

  const search = params.toString();
  return search === '' ? '' : `?${search}`;
}

/** The screen as Potok's page holds it: `/list?p=…`, or null for the start. */
export function routePage(route: Route): string | null {
  const search = routeSearch(route);
  if (search === '') return null;

  const params = new URLSearchParams(search);
  const page = params.get('page');
  const screen = SCREENS.includes(page as Screen) ? (page as Screen) : HOME.screen;
  params.delete('page');
  const rest = params.toString();

  return `/${screen}${rest === '' ? '' : `?${rest}`}`;
}
