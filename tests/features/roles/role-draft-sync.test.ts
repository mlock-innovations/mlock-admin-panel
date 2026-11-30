import { describe, expect, it } from 'vitest';
import { reconcileDraft, type RoleDraft } from '@/features/roles/lib/role-draft';

const OLD: RoleDraft = { name: 'Finance', description: 'Money', permissions: { payments: ['read'] } };
const FRESH: RoleDraft = { name: 'Finance team', description: 'Money', permissions: { payments: ['read', 'write'] } };

describe('reconcileDraft', () => {
  it('takes the fresh role when nothing was typed', () => {
    expect(reconcileDraft(OLD, OLD, FRESH)).toEqual(FRESH);
  });

  it('keeps what was typed when the name was edited', () => {
    const typed: RoleDraft = { ...OLD, name: 'Cash' };
    expect(reconcileDraft(typed, OLD, FRESH)).toEqual(typed);
  });

  it('keeps what was chosen when the access was edited', () => {
    const chosen: RoleDraft = { ...OLD, permissions: { payments: ['read', 'write'], analytics: ['read'] } };
    expect(reconcileDraft(chosen, OLD, FRESH)).toEqual(chosen);
  });

  it('treats extra spaces around the text as untouched', () => {
    const spaced: RoleDraft = { ...OLD, name: '  Finance ', description: ' Money  ' };
    expect(reconcileDraft(spaced, OLD, FRESH)).toEqual(FRESH);
  });
});
