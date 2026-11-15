import { describe, expect, it } from 'vitest';
import { unlockedPages, type RolePermissions } from '@/features/roles/lib/role-editor';

function pagePaths(permissions: RolePermissions): string[] {
  return unlockedPages(permissions).map((rule) => rule.path);
}

// The Wallet page loads its customer list from the users routes, so wallet access alone cannot open it.
describe('unlockedPages and the Wallet page', () => {
  it('does not list Wallet for wallet access alone', () => {
    expect(pagePaths({ wallet: ['read'] })).not.toContain('/wallet');
  });

  it('lists Wallet when users access comes with it', () => {
    expect(pagePaths({ wallet: ['read'], users: ['read'] })).toContain('/wallet');
  });

  it('lists Wallet for full access', () => {
    expect(pagePaths({ all: true })).toContain('/wallet');
  });
});
