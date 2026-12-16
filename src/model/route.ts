// The screen stands in the address, so a reload, a link and Back land on the
// same place. `?page=`, `?p=` for a project, `?t=` for an open task.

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

export function parseRoute(search: string): Route {
  const params = new URLSearchParams(search);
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
