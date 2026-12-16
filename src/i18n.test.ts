import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { keys, toCyrillic, translator } from './i18n';

describe('the words', () => {
  it('exist in both languages, key for key', () => {
    expect([...keys.en].sort()).toEqual([...keys.sr].sort());
  });

  it('fill in what a sentence asks for', () => {
    const t = translator('sr');
    expect(t('progressOf', { done: 3, total: 5 })).toBe('3 od 5');
    expect(t('overdueBy', { n: 2 })).toBe('prekoračen 2 d');
    expect(t('movedTo')).toBe('premešten u {name}');
  });

  it('speak English, Serbian and Cyrillic', () => {
    expect(translator('en')('tabBoard')).toBe('Board');
    expect(translator('sr')('tabBoard')).toBe('Tabla');
    expect(translator('sr-Cyrl')('tabBoard')).toBe('Табла');
    expect(toCyrillic('Ljubav i nežnost')).toBe('Љубав и нежност');
  });

  it('are all there: every key the app asks for is in the dictionary', () => {
    const root = path.dirname(fileURLToPath(import.meta.url));
    const used = new Set<string>();

    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === 'model') continue;
          walk(full);
          continue;
        }
        if (!entry.name.endsWith('.ts') || entry.name.endsWith('.test.ts') || entry.name === 'i18n.ts') continue;

        const source = readFileSync(full, 'utf8');
        for (const match of source.matchAll(/\bt\(\s*'([a-zA-Z0-9_]+)'/g)) used.add(match[1]!);
      }
    };

    walk(root);

    const missing = [...used].filter((key) => !keys.sr.includes(key));
    expect(missing).toEqual([]);
    expect(used.size).toBeGreaterThan(20);
  });
});
