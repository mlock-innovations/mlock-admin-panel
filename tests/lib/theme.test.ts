import { describe, it, expect } from 'vitest';
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY, parseTheme } from '@/lib/theme';

function runInitScript(stored: string | null, storageThrows = false): Set<string> {
  const classes = new Set<string>();
  const documentStub = {
    documentElement: {
      classList: {
        add: (c: string) => classes.add(c),
        remove: (c: string) => classes.delete(c),
      },
    },
  };
  const storageStub = {
    getItem: (key: string): string | null => {
      if (storageThrows) throw new Error('storage blocked');
      return key === THEME_STORAGE_KEY ? stored : null;
    },
  };
  new Function('document', 'localStorage', THEME_INIT_SCRIPT)(documentStub, storageStub);
  return classes;
}

describe('theme init script', () => {
  it('defaults to dark when nothing is stored', () => {
    expect(runInitScript(null).has('dark')).toBe(true);
  });
  it('stays light when light is stored', () => {
    expect(runInitScript('light').has('dark')).toBe(false);
  });
  it('uses dark when dark is stored', () => {
    expect(runInitScript('dark').has('dark')).toBe(true);
  });
  it('falls back to dark for garbage values', () => {
    expect(runInitScript('purple').has('dark')).toBe(true);
  });
  it('falls back to dark when storage is blocked', () => {
    expect(runInitScript(null, true).has('dark')).toBe(true);
  });
});

describe('parseTheme', () => {
  it('only accepts light, everything else is dark', () => {
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme(null)).toBe('dark');
    expect(parseTheme('x')).toBe('dark');
  });
});
