import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from './config';
import { EMPTY_FILTER, counts, filterTasks, groupBoard, isOverdue, neighbour, projectProgress } from './board';
import type { Task } from './types';

const settings: Settings = DEFAULT_SETTINGS;

type Over = Partial<Task>;
const task = (over: Over): Task => ({
  v: 1,
  key: 't.aaaaa',
  rev: 1,
  project: null,
  title: 'Zadatak',
  note: '',
  status: 's.todo',
  assignee: null,
  assigneeName: null,
  due: null,
  priority: 'normal',
  points: 0,
  order: 10,
  checklist: [],
  by: null,
  byName: null,
  ...over,
});

const rows: Task[] = [
  task({ key: 't.aaaaa', title: 'Popraviti krov', order: 10, assignee: 3, due: '2026-12-10' }),
  task({ key: 't.bbbbb', title: 'Nabaviti grede', note: 'za krov', status: 's.doing', order: 20, assignee: 1 }),
  task({ key: 't.ccccc', title: 'Očistiti plac', status: 's.done', order: 30, project: 'p.aaaaa' }),
  task({ key: 't.ddddd', title: 'Pisati izveštaj', status: 's.todo', order: 40, project: 'p.aaaaa' }),
];

const today = '2026-12-16';

describe('filters', () => {
  it('keep what matches the project, the person, the words and the deadline', () => {
    expect(filterTasks(rows, { ...EMPTY_FILTER, project: 'p.aaaaa' }, 1, today, settings).map((t) => t.key)).toEqual([
      't.ccccc',
      't.ddddd',
    ]);
    expect(filterTasks(rows, { ...EMPTY_FILTER, mine: true }, 3, today, settings).map((t) => t.key)).toEqual(['t.aaaaa']);
    expect(filterTasks(rows, { ...EMPTY_FILTER, q: 'KROV' }, 1, today, settings).map((t) => t.key)).toEqual([
      't.aaaaa',
      't.bbbbb',
    ]);
    expect(filterTasks(rows, { ...EMPTY_FILTER, overdue: true }, 1, today, settings).map((t) => t.key)).toEqual(['t.aaaaa']);
    expect(filterTasks(rows, { ...EMPTY_FILTER, assignee: 'me' }, null, today, settings)).toEqual([]);
  });
});

describe('the board', () => {
  it('falls into the columns of the settings, in their order', () => {
    const board = groupBoard(rows, settings);

    expect(board.map((column) => column.status.key)).toEqual(['s.todo', 's.doing', 's.done']);
    expect(board.map((column) => column.tasks.length)).toEqual([2, 1, 1]);
  });

  it('counts what is open and what is late, but not a finished task', () => {
    expect(counts(rows, settings, today)).toEqual({ total: 4, done: 1, open: 3, overdue: 1 });
    expect(isOverdue(rows[0]!, settings, today)).toBe(true);
    expect(isOverdue(rows[2]!, settings, today)).toBe(false);
  });

  it('measures a project by its finished tasks', () => {
    expect(projectProgress(rows, settings, 'p.aaaaa')).toEqual({ done: 1, total: 2 });
    expect(projectProgress(rows, settings, 'p.bbbbb')).toEqual({ done: 0, total: 0 });
  });

  it('moves a column back and forth, and nowhere past the ends', () => {
    expect(neighbour(settings, 's.doing', 1)?.key).toBe('s.done');
    expect(neighbour(settings, 's.todo', -1)).toBeUndefined();
    expect(neighbour(settings, 's.done', 1)).toBeUndefined();
  });
});
