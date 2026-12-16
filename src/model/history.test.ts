import { describe, expect, it } from 'vitest';
import { changesBetween, revisionsOf, taskHistory } from './history';
import type { Task } from './types';

const task = (over: Partial<Task>): Task => ({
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

describe('revisions', () => {
  it('go from the oldest to the newest, of one key only', () => {
    const rows = [task({ rev: 3 }), task({ rev: 1 }), task({ key: 't.bbbbb', rev: 9 })];
    expect(revisionsOf(rows, 't.aaaaa').map((row) => row.rev)).toEqual([1, 3]);
  });
});

describe('what changed', () => {
  it('names only the fields that differ', () => {
    const before = task({});
    const after = task({ rev: 2, status: 's.doing', due: '2026-12-20', assignee: 3 });

    expect(changesBetween(before, after)).toEqual([
      { field: 'status', from: 's.todo', to: 's.doing' },
      { field: 'assignee', from: '', to: '3' },
      { field: 'due', from: '', to: '2026-12-20' },
    ]);
  });

  it('says nothing when nothing changed', () => {
    expect(changesBetween(task({}), task({ rev: 2 }))).toEqual([]);
  });

  it('counts a checklist as done of all', () => {
    const before = task({ checklist: [{ id: 'aaaaaa', text: 'a', done: false }] });
    const after = task({ rev: 2, checklist: [{ id: 'aaaaaa', text: 'a', done: true }] });

    expect(changesBetween(before, after)).toEqual([{ field: 'checklist', from: '0/1', to: '1/1' }]);
  });

  it('keeps the first revision without changes', () => {
    const history = taskHistory([task({ rev: 1 }), task({ rev: 2, title: 'Novi naslov' })], 't.aaaaa');

    expect(history.map((entry) => entry.rev)).toEqual([1, 2]);
    expect(history[0]?.changes).toEqual([]);
    expect(history[1]?.changes).toEqual([{ field: 'title', from: 'Zadatak', to: 'Novi naslov' }]);
  });
});
