import { describe, expect, it } from 'vitest';
import { HIDDEN_FOR_NOW, NAV_ITEMS, breadcrumbsFor, buildNavSections } from '@/components/layout/nav-config';

// Pages kept in the code but hidden from the menu until the feature is in use.

describe('pages hidden for now', () => {
  it('lists cameras, churn, hardware and shift report as hidden', () => {
    expect(HIDDEN_FOR_NOW).toEqual(expect.arrayContaining(['/cameras', '/churn', '/hardware', '/shift']));
  });

  it('keeps hidden pages out of the menu', () => {
    const paths = NAV_ITEMS.map((item) => item.path);
    for (const hidden of HIDDEN_FOR_NOW) expect(paths).not.toContain(hidden);
  });

  it('keeps hidden pages out of the sidebar sections', () => {
    const { top, sections } = buildNavSections(NAV_ITEMS);
    const shown = [...top, ...sections.flatMap((s) => s.items)].map((item) => item.path);
    for (const hidden of HIDDEN_FOR_NOW) expect(shown).not.toContain(hidden);
  });

  it('still shows every page that is not hidden', () => {
    const paths = NAV_ITEMS.map((item) => item.path);
    for (const path of ['/dashboard', '/stations', '/revenue', '/coupons', '/audit', '/app-content']) {
      expect(paths).toContain(path);
    }
  });

  it('still gives a hidden page a breadcrumb when it is opened by its address', () => {
    expect(breadcrumbsFor('/cameras').map((c) => c.label)).toEqual(['Operations', 'Cameras']);
  });
});
