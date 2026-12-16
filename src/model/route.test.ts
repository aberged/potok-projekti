import { describe, expect, it } from 'vitest';
import { HOME, parseRoute, routeSearch } from './route';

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
});
