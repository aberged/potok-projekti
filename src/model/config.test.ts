import { describe, expect, it } from 'vitest';
import {
  COLLECTIONS,
  COMMENTS,
  DEFAULT_SETTINGS,
  PROJECTS,
  TASKS,
  isDoneStatus,
  newStatus,
  nextOrder,
  problems,
  rulesFor,
  settingsFrom,
  statusName,
  toConfigData,
  type Settings,
} from './config';

describe('the settings of a board', () => {
  it('are the defaults while the editor has not saved any', () => {
    expect(settingsFrom(null)).toEqual(DEFAULT_SETTINGS);
    expect(settingsFrom({})).toEqual(DEFAULT_SETTINGS);
  });

  it('come back as they were saved', () => {
    const settings: Settings = {
      ...DEFAULT_SETTINGS,
      name: '  Gradnja  ',
      features: { ...DEFAULT_SETTINGS.features, points: true, comments: false },
      write: ['everyone', 'tim'],
      read: ['everyone'],
    };

    const back = settingsFrom(toConfigData(settings));

    expect(back.name).toBe('Gradnja');
    expect(back.features.points).toBe(true);
    expect(back.features.comments).toBe(false);
    expect(back.write).toEqual(['everyone', 'tim']);
    expect(back.statuses.map((status) => status.name)).toEqual(['Za rad', 'U radu', 'Gotovo']);
  });

  it('refuse columns without a name, two with one name, and no writers', () => {
    const broken: Settings = {
      ...DEFAULT_SETTINGS,
      statuses: [newStatus(''), newStatus('Isto'), newStatus('isto')],
      write: [],
    };

    expect(problems(broken)).toEqual(['columnName', 'duplicateColumn', 'noWriters']);
    expect(problems({ ...DEFAULT_SETTINGS, statuses: [] })).toContain('noColumns');
    expect(problems(DEFAULT_SETTINGS)).toEqual([]);
  });
});

describe('the rules of the collections', () => {
  it('let the chosen roles write and read, and authors edit their own', () => {
    const rules = rulesFor({ ...DEFAULT_SETTINGS, write: ['tim'], read: ['everyone'] });

    expect(Object.keys(rules).sort()).toEqual([...COLLECTIONS].sort());
    expect(rules[TASKS]?.write).toEqual(['tim']);
    expect(rules[PROJECTS]?.read).toEqual(['everyone']);
    expect(rules[COMMENTS]?.edit_own).toBe(true);
  });
});

describe('columns', () => {
  it('know which one finishes a task', () => {
    expect(isDoneStatus(DEFAULT_SETTINGS, 's.done')).toBe(true);
    expect(isDoneStatus(DEFAULT_SETTINGS, 's.doing')).toBe(false);
    expect(isDoneStatus(DEFAULT_SETTINGS, 'nepoznat')).toBe(false);
  });

  it('say their name, or the key when they are gone', () => {
    expect(statusName(DEFAULT_SETTINGS, 's.doing')).toBe('U radu');
    expect(statusName(DEFAULT_SETTINGS, 's.gone')).toBe('s.gone');
  });

  it('put a new card after the last one, in tens', () => {
    expect(nextOrder([])).toBe(10);
    expect(nextOrder([10, 30, 20])).toBe(40);
  });
});
