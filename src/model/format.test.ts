import { describe, expect, it } from 'vitest';
import { daysBetween, formatDay, gap, isDay, shiftDay, today } from './format';

describe('days', () => {
  it('takes the day of the viewer, not of UTC', () => {
    expect(today(new Date(2026, 11, 16, 23, 30))).toBe('2026-12-16');
    expect(today(new Date(2026, 0, 2, 0, 5))).toBe('2026-01-02');
  });

  it('knows a day from anything else', () => {
    expect(isDay('2026-12-16')).toBe(true);
    expect(isDay('2026-2-16')).toBe(false);
    expect(isDay('16.12.2026.')).toBe(false);
    expect(isDay(2026)).toBe(false);
    expect(isDay(null)).toBe(false);
  });

  it('counts whole days, back and forth', () => {
    expect(daysBetween('2026-12-16', '2026-12-19')).toBe(3);
    expect(daysBetween('2026-12-19', '2026-12-16')).toBe(-3);
    expect(daysBetween('2026-12-16', '2026-12-16')).toBe(0);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
  });

  it('moves a day across a month and a year', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('writes the day in each language', () => {
    expect(formatDay('2026-12-16', 'sr')).toBe('16. 12. 2026.');
    expect(formatDay('2026-12-16', 'sr-Cyrl')).toBe('16. 12. 2026.');
    expect(formatDay('2026-12-16', 'en')).toBe('Dec 16, 2026');
    expect(formatDay('nije dan', 'sr')).toBe('nije dan');
  });

  it('measures a due date from today, and nothing without one', () => {
    expect(gap('2026-12-20', '2026-12-16')).toBe(4);
    expect(gap('2026-12-10', '2026-12-16')).toBe(-6);
    expect(gap(null, '2026-12-16')).toBeNull();
    expect(gap('2026-12-16', 'nije dan')).toBeNull();
  });
});
