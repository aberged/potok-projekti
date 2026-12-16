// Keys of values. Potok adds every change as a new value, so the app names
// what it writes: a key stays the same through changes, and the highest `rev`
// of a key is its state.

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';
const KEY = /^[a-z][a-z0-9]*\.[a-z0-9]{2,31}$/;

/** A short id from `random`, in base 36; the same `random` gives the same id. */
export function newId(length = 6, random: () => number = Math.random): string {
  let id = '';
  for (let index = 0; index < length; index += 1) {
    id += ALPHABET[Math.floor(random() * ALPHABET.length)] ?? '0';
  }

  return id;
}

/** `t.4f2k1` for a task, `p.9x0c2` for a project, `c.7a1m3` for a comment. */
export function newKey(prefix: string, random: () => number = Math.random): string {
  return `${prefix}.${newId(5, random)}`;
}

export function isKey(value: unknown, prefix?: string): boolean {
  if (typeof value !== 'string' || !KEY.test(value)) return false;
  return prefix === undefined || value.startsWith(`${prefix}.`);
}
