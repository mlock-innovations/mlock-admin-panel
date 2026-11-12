import { describe, expect, it } from 'vitest';
import {
  buildTemplateCategoryChips,
  duplicateFormValues,
  filterTemplatesByCategory,
} from '../../features/notifications/lib/template-display';

function tpl(category: string) {
  return { category };
}

describe('buildTemplateCategoryChips', () => {
  it('lists All first, then categories in a fixed order, hiding empty ones', () => {
    const chips = buildTemplateCategoryChips([tpl('offer'), tpl('operational'), tpl('operational'), tpl('marketing')], 'all');
    expect(chips).toEqual([
      { value: 'all', label: 'All', count: 4 },
      { value: 'operational', label: 'Operational', count: 2 },
      { value: 'marketing', label: 'Marketing', count: 1 },
      { value: 'offer', label: 'Offer', count: 1 },
    ]);
  });

  it('keeps the selected category visible even when it has no templates left', () => {
    const chips = buildTemplateCategoryChips([tpl('operational')], 'alert');
    expect(chips.map((c) => [c.value, c.count])).toEqual([
      ['all', 1],
      ['operational', 1],
      ['alert', 0],
    ]);
  });

  it('shows only All when there are no templates', () => {
    expect(buildTemplateCategoryChips([], 'all')).toEqual([{ value: 'all', label: 'All', count: 0 }]);
  });

  it('counts an unknown category in All but gives it no chip', () => {
    const chips = buildTemplateCategoryChips([tpl('seasonal'), tpl('alert')], 'all');
    expect(chips).toEqual([
      { value: 'all', label: 'All', count: 2 },
      { value: 'alert', label: 'Alert', count: 1 },
    ]);
  });
});

describe('filterTemplatesByCategory', () => {
  const list = [tpl('alert'), tpl('offer'), tpl('alert'), tpl('seasonal')];

  it('returns everything for All', () => {
    expect(filterTemplatesByCategory(list, 'all')).toHaveLength(4);
  });

  it('returns only the chosen category', () => {
    expect(filterTemplatesByCategory(list, 'alert')).toHaveLength(2);
    expect(filterTemplatesByCategory(list, 'marketing')).toHaveLength(0);
  });
});

describe('duplicateFormValues', () => {
  const base = {
    name: 'Locker expiry warning',
    title: 'Your locker is about to expire',
    body: 'Please collect your items.',
    subject: 'Heads up',
    channel: 'email',
    category: 'alert',
  };

  it('copies the template into form values and marks the name as a copy', () => {
    expect(duplicateFormValues(base)).toEqual({
      name: 'Locker expiry warning (copy)',
      title: 'Your locker is about to expire',
      body: 'Please collect your items.',
      subject: 'Heads up',
      channel: 'email',
      category: 'alert',
    });
  });

  it('shortens a long name so the copy still fits the 100 character limit', () => {
    const result = duplicateFormValues({ ...base, name: 'a'.repeat(100) });
    expect(result).not.toBeNull();
    expect(result?.name.length).toBe(100);
    expect(result?.name.endsWith(' (copy)')).toBe(true);
  });

  it('turns a missing subject into an empty string', () => {
    expect(duplicateFormValues({ ...base, channel: 'push', subject: null })?.subject).toBe('');
    expect(duplicateFormValues({ ...base, channel: 'push', subject: undefined })?.subject).toBe('');
  });

  it('returns null for a channel the form cannot create', () => {
    expect(duplicateFormValues({ ...base, channel: 'sms' })).toBeNull();
  });

  it('returns null for an unknown category', () => {
    expect(duplicateFormValues({ ...base, category: 'seasonal' })).toBeNull();
  });
});
