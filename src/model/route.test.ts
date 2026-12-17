import { describe, expect, it } from 'vitest';
import { HOME, parseRoute, parseRoutePage, routePage, routeSearch } from './route';

describe('the address', () => {
  it('opens the board when it names nothing it knows', () => {
    expect(parseRoute('')).toEqual(HOME);
    expect(parseRoute('?page=nesto')).toEqual(HOME);
    expect(parseRoute('?p=t.aaaaa&t=p.bbbbb')).toEqual(HOME);
  });

  it('carries the screen, the project, the open task and the filters', () => {
    const route = parseRoute('?page=list&p=p.abcde&t=t.abcde&mine=1&late=1&q=krov');

    expect(route).toEqual({ screen: 'list', project: 'p.abcde', task: 't.abcde', mine: true, overdue: true, q: 'krov' });
  });

  it('reads back what it wrote', () => {
    const route = { screen: 'projects' as const, project: 'p.abcde', task: null, mine: true, overdue: false, q: '  krov  ' };
    expect(routeSearch(route)).toBe('?page=projects&p=p.abcde&mine=1&q=krov');
    expect(parseRoute(routeSearch(route))).toEqual({ ...route, q: 'krov' });
  });

  it('writes nothing for the board at its start', () => {
    expect(routeSearch(HOME)).toBe('');
  });

  it('gives the screen as a page path, and null for the start', () => {
    expect(routePage(HOME)).toBeNull();
    expect(routePage({ ...HOME, screen: 'list' })).toBe('/list');
    expect(routePage({ ...HOME, screen: 'board', mine: true })).toBe('/board?mine=1');
    expect(routePage({ ...HOME, screen: 'projects', project: 'p.abcde', q: 'krov' })).toBe('/projects?p=p.abcde&q=krov');
  });

  it('reads back the page path, and the older query value', () => {
    const route = { screen: 'list' as const, project: 'p.abcde', task: 't.abcde', mine: true, overdue: false, q: 'krov' };

    expect(parseRoutePage(routePage(route))).toEqual(route);
    expect(parseRoutePage(null)).toEqual(HOME);
    expect(parseRoutePage('page=list&p=p.abcde')).toEqual({ ...HOME, screen: 'list', project: 'p.abcde' });
    expect(parseRoutePage('mine=1')).toEqual({ ...HOME, mine: true });
  });

  it('reads the page path from a potok address', () => {
    expect(parseRoute('?page=%2Flist%3Fp%3Dp.abcde%26mine%3D1')).toEqual({
      ...HOME,
      screen: 'list',
      project: 'p.abcde',
      mine: true,
    });
  });
});
