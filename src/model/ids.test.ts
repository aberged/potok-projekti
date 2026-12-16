import { describe, expect, it } from 'vitest';
import { isKey, newId, newKey } from './ids';

const fixed = (values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length]!;
};

describe('keys', () => {
  it('gives the same id for the same random numbers', () => {
    expect(newId(5, fixed([0, 0.5, 0.25, 0.99, 0.1]))).toBe(newId(5, fixed([0, 0.5, 0.25, 0.99, 0.1])));
    expect(newId(6, () => 0)).toBe('000000');
  });

  it('names a value by its kind', () => {
    const key = newKey('t', fixed([0.1, 0.2, 0.3, 0.4, 0.5]));
    expect(key.startsWith('t.')).toBe(true);
    expect(isKey(key)).toBe(true);
    expect(isKey(key, 't')).toBe(true);
    expect(isKey(key, 'p')).toBe(false);
  });

  it('takes no key a value would refuse', () => {
    expect(isKey('')).toBe(false);
    expect(isKey('T.abcde')).toBe(false);
    expect(isKey('t.')).toBe(false);
    expect(isKey('t.abc de')).toBe(false);
    expect(isKey(null)).toBe(false);
  });
});
