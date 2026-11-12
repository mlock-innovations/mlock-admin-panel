import { describe, expect, it } from 'vitest';
import { actionsMatching, describeEntry } from '@/features/audit/lib/audit-display';

describe('actionsMatching', () => {
  it('finds the actions whose plain label contains the words, ignoring capitals', () => {
    expect([...actionsMatching('PRICE')].sort()).toEqual(['CREATE_PRICING_RULE', 'UPDATE_PRICING_RULE']);
    expect(actionsMatching('refund')).toContain('ISSUE_REFUND');
  });

  it('trims the text and gives nothing for empty text or no match', () => {
    expect(actionsMatching('  price  ').length).toBe(2);
    expect(actionsMatching('   ')).toEqual([]);
    expect(actionsMatching('zebra-unique')).toEqual([]);
  });
});

describe('describeEntry', () => {
  it('says who did what in one sentence', () => {
    expect(describeEntry({ action: 'UPDATE_PRICING_RULE', admin_name: 'Asha', admin_id: 'x' })).toBe('Asha changed a price.');
    expect(describeEntry({ action: 'ADMIN_LOGIN_SUCCEEDED', admin_name: 'Asha', admin_id: 'x' })).toBe('Asha signed in.');
  });

  it('says "An admin" when the name is not known', () => {
    expect(describeEntry({ action: 'UPDATE_PRICING_RULE', admin_id: 'x' })).toBe('An admin changed a price.');
  });

  it('still reads well for an action it has never seen', () => {
    expect(describeEntry({ action: 'SOME_NEW_THING', admin_name: 'Asha', admin_id: 'x' })).toBe('Asha some new thing.');
  });
});
