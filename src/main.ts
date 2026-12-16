import { render } from 'lit-html';
import { parseRoute } from './model/route';
import { boot } from './store/data';
import { closeTask, startRouting } from './store/route';
import { getState, onChange, setState } from './store/state';
import { appView } from './views/app';

if (import.meta.env.DEV) {
  const { seedDev } = await import('./dev-tools');
  const { installDevPotok } = await import('./potok-dev');
  seedDev();
  installDevPotok();
}

// No top-level await below this point: the build wrapper (vite.config.ts) runs
// this code inside a plain function.

setState({ route: parseRoute(location.search) });

const root = document.querySelector<HTMLElement>('#projekti')!;

onChange(() => render(appView(), root));
render(appView(), root);

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (getState().open || getState().creating) closeTask();
});

void boot().then(() => startRouting());
