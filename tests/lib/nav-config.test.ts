import { describe, it, expect } from 'vitest';
import {
  ALL_NAV_ITEMS,
  NAV_GROUPS,
  NAV_ITEMS,
  SIMULATOR_ITEM,
  breadcrumbsFor,
  buildNavSections,
  filterNavItems,
  groupOfPath,
  isPathActive,
} from '../../components/layout/nav-config';

describe('isPathActive', () => {
  it('matches the page itself and pages inside it, not look-alikes', () => {
    expect(isPathActive('/stations', '/stations')).toBe(true);
    expect(isPathActive('/stations/abc', '/stations')).toBe(true);
    expect(isPathActive('/stationsX', '/stations')).toBe(false);
    expect(isPathActive('/users', '/stations')).toBe(false);
  });
});

describe('groupOfPath', () => {
  it('finds the group of a listed page', () => {
    expect(groupOfPath('/stations')).toBe('Operations');
    expect(groupOfPath('/refunds')).toBe('Money');
    expect(groupOfPath('/audit')).toBe('Admin');
  });

  it('finds the group of a page inside a listed page', () => {
    expect(groupOfPath('/bookings/abc')).toBe('Operations');
  });

  it('returns null for top-level and unknown pages', () => {
    expect(groupOfPath('/dashboard')).toBeNull();
    expect(groupOfPath('/stationsX')).toBeNull();
  });
});

describe('nav data integrity', () => {
  it('has no duplicate paths', () => {
    const paths = [...ALL_NAV_ITEMS, SIMULATOR_ITEM].map((i) => i.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('every grouped path is a real nav item', () => {
    const known = new Set([...ALL_NAV_ITEMS, SIMULATOR_ITEM].map((i) => i.path));
    for (const group of NAV_GROUPS) {
      for (const path of group.paths) expect(known.has(path)).toBe(true);
    }
  });

  it('only Dashboard, Emergency and Alerts stay at the top level', () => {
    const { top } = buildNavSections(NAV_ITEMS);
    expect(top.map((i) => i.path)).toEqual(['/dashboard', '/emergency', '/alerts']);
  });
});

describe('buildNavSections', () => {
  it('leaves out groups with no visible items', () => {
    const only = NAV_ITEMS.filter((i) => i.path === '/stations' || i.path === '/users');
    const { sections } = buildNavSections(only);
    expect(sections.map((s) => s.name)).toEqual(['Operations', 'Customers']);
  });

  it('keeps the group order from NAV_GROUPS', () => {
    const { sections } = buildNavSections([...NAV_ITEMS, SIMULATOR_ITEM]);
    expect(sections.map((s) => s.name)).toEqual(NAV_GROUPS.map((g) => g.name));
  });
});

describe('filterNavItems', () => {
  it('returns everything for an empty query', () => {
    expect(filterNavItems(NAV_ITEMS, '   ')).toHaveLength(NAV_ITEMS.length);
  });

  it('matches labels ignoring case', () => {
    expect(filterNavItems(NAV_ITEMS, 'STAT').map((i) => i.path)).toEqual(['/stations']);
  });
});

describe('breadcrumbsFor', () => {
  it('gives group then page for a grouped page', () => {
    expect(breadcrumbsFor('/stations')).toEqual([{ label: 'Operations' }, { label: 'Stations', href: '/stations' }]);
  });

  it('works for pages inside a page', () => {
    expect(breadcrumbsFor('/bookings/abc')).toEqual([{ label: 'Operations' }, { label: 'Bookings', href: '/bookings' }]);
  });

  it('gives only the page for a top-level page', () => {
    expect(breadcrumbsFor('/dashboard')).toEqual([{ label: 'Dashboard', href: '/dashboard' }]);
  });

  it('knows the account page', () => {
    expect(breadcrumbsFor('/account')).toEqual([{ label: 'My account' }]);
  });

  it('gives an empty trail for unknown pages', () => {
    expect(breadcrumbsFor('/nowhere')).toEqual([]);
  });
});
