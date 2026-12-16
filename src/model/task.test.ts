import { describe, expect, it } from 'vitest';
import {
  MAX_NOTE,
  MAX_TITLE,
  checklistProgress,
  cleanTask,
  emptyTask,
  latestByKey,
  liveTasks,
  taskProblem,
} from './task';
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

describe('the state of a task', () => {
  it('is the value with the highest revision', () => {
    const latest = latestByKey([task({ rev: 1, title: 'prvi' }), task({ rev: 3, title: 'treći' }), task({ rev: 2 })]);
    expect(latest.get('t.aaaaa')?.title).toBe('treći');
  });

  it('keeps the newer row when two carry the same revision', () => {
    const latest = latestByKey([
      task({ rev: 2, title: 'stariji', id: 10 }),
      task({ rev: 2, title: 'noviji', id: 11 }),
    ]);
    expect(latest.get('t.aaaaa')?.title).toBe('noviji');
  });

  it('keeps the first when neither row has an id', () => {
    const latest = latestByKey([task({ rev: 2, title: 'prvi' }), task({ rev: 2, title: 'drugi' })]);
    expect(latest.get('t.aaaaa')?.title).toBe('prvi');
  });

  it('leaves out a deleted task and sorts the rest', () => {
    const rows = [
      task({ key: 't.bbbbb', order: 30 }),
      task({ key: 't.aaaaa', order: 10 }),
      task({ key: 't.ccccc', rev: 5, deleted: true }),
    ];

    expect(liveTasks(rows).map((item) => item.key)).toEqual(['t.aaaaa', 't.bbbbb']);
  });
});

describe('what a form sends', () => {
  it('trims, caps and fills what was left out', () => {
    const clean = cleanTask(
      {
        key: 't.aaaaa',
        title: `  ${'x'.repeat(MAX_TITLE + 20)}  `,
        note: `  ${'n'.repeat(MAX_NOTE + 20)}  `,
        priority: 'high',
        points: 500,
        checklist: [{ id: 'ab', text: '  prvo  ', done: true }],
      },
      's.doing',
    );

    expect(clean.title).toHaveLength(MAX_TITLE);
    expect(clean.note).toHaveLength(MAX_NOTE);
    expect(clean.status).toBe('s.doing');
    expect(clean.priority).toBe('high');
    expect(clean.points).toBe(100);
    expect(clean.checklist[0]?.text).toBe('prvo');
    expect(clean.checklist[0]?.done).toBe(true);
    expect(clean.checklist[0]?.id).toHaveLength(6);
  });

  it('refuses a due date that is not a day, and a project that is not a project key', () => {
    const clean = cleanTask({ key: 't.aaaaa', due: '16.12.2026.', project: 't.aaaaa' }, 's.todo');
    expect(clean.due).toBeNull();
    expect(clean.project).toBeNull();
  });

  it('takes the first column for a task with no status', () => {
    expect(cleanTask({ key: 't.aaaaa', status: '' }, 's.todo').status).toBe('s.todo');
    expect(emptyTask('t.bbbbb', 's.done').status).toBe('s.done');
  });

  it('needs a title', () => {
    expect(taskProblem({ title: '  ' })).toBe('requiredTitle');
    expect(taskProblem({ title: 'Radi' })).toBeNull();
  });

  it('counts the checklist', () => {
    const progress = checklistProgress(
      task({ checklist: [{ id: 'aaaaaa', text: 'a', done: true }, { id: 'bbbbbb', text: 'b', done: false }] }),
    );
    expect(progress).toEqual({ done: 1, total: 2 });
  });
});
