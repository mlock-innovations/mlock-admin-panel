import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_CONTENT_TABS, DEFAULT_APP_CONTENT_TAB } from '@/features/app-content/lib/app-content-tabs';

// App Content is split into tabs. Switching tab must never throw away what someone has typed.

describe('app content tabs', () => {
  it('has the four sections in a fixed order', () => {
    expect(APP_CONTENT_TABS.map((t) => t.id)).toEqual(['contact', 'legal', 'version', 'faq']);
  });

  it('gives every tab a unique id and a plain sentence-case label', () => {
    const ids = APP_CONTENT_TABS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const tab of APP_CONTENT_TABS) {
      expect(tab.label.trim()).not.toBe('');
      expect(tab.label).not.toBe(tab.label.toUpperCase());
    }
  });

  it('opens on the first tab', () => {
    expect(DEFAULT_APP_CONTENT_TAB).toBe(APP_CONTENT_TABS[0]?.id);
  });

  it('keeps every panel mounted and only hides the inactive ones, so unsaved text survives a tab switch', () => {
    const source = readFileSync(join(process.cwd(), 'features', 'app-content', 'components', 'AppContentView.tsx'), 'utf8');
    expect(source.match(/role="tabpanel"/g)?.length).toBe(4);
    expect(source.match(/hidden=\{tab !== '/g)?.length).toBe(4);
  });
});
