import { describe, expect, it } from 'vitest';
import type { VersionPolicy } from '@/features/app-content/types/app-content.types';
import { blocksMoreUsers, checkVersionPolicy, isAbove, policyDirty, trimPolicy } from '@/features/app-content/lib/version-form';

// The rules for the Android version control form. Getting these wrong could lock every customer out of the app.

const policy = (minVersion: string, latestVersion: string, playStoreUrl = ''): VersionPolicy => ({ minVersion, latestVersion, playStoreUrl });

describe('isAbove', () => {
  it('compares numbers, not text, so 1.10.0 is above 1.9.0', () => {
    expect(isAbove('1.10.0', '1.9.0')).toBe(true);
    expect(isAbove('1.9.0', '1.10.0')).toBe(false);
  });

  it('is false for equal versions', () => {
    expect(isAbove('1.5.0', '1.5.0')).toBe(false);
  });

  it('looks at major, then minor, then patch', () => {
    expect(isAbove('2.0.0', '1.99.99')).toBe(true);
    expect(isAbove('1.2.1', '1.2.0')).toBe(true);
  });
});

describe('checkVersionPolicy', () => {
  it('accepts a valid policy and an empty one', () => {
    expect(checkVersionPolicy(policy('1.0.0', '1.5.0', 'https://play.google.com/store/apps/details?id=in.mlock.app'))).toBe('');
    expect(checkVersionPolicy(policy('', ''))).toBe('');
  });

  it('rejects a version that is not in the form 1.2.3', () => {
    expect(checkVersionPolicy(policy('1.0', '1.5.0'))).toMatch(/Minimum version/);
    expect(checkVersionPolicy(policy('', 'v2'))).toMatch(/Latest version/);
  });

  it('rejects a minimum with no latest version', () => {
    expect(checkVersionPolicy(policy('1.0.0', ''))).toMatch(/latest released version/);
  });

  it('rejects a minimum higher than the latest version', () => {
    expect(checkVersionPolicy(policy('2.0.0', '1.5.0'))).toMatch(/cannot be higher/);
  });

  it('only accepts a Google Play link', () => {
    expect(checkVersionPolicy(policy('', '', 'https://example.com/app'))).toMatch(/Play Store link/);
  });
});

describe('blocksMoreUsers', () => {
  it('is true when the minimum is newly set', () => {
    expect(blocksMoreUsers(policy('1.2.0', '1.5.0'), policy('', '1.5.0'))).toBe(true);
  });

  it('is true when the minimum is raised', () => {
    expect(blocksMoreUsers(policy('1.3.0', '1.5.0'), policy('1.2.0', '1.5.0'))).toBe(true);
  });

  it('is false when the minimum is lowered, cleared or unchanged', () => {
    expect(blocksMoreUsers(policy('1.1.0', '1.5.0'), policy('1.2.0', '1.5.0'))).toBe(false);
    expect(blocksMoreUsers(policy('', '1.5.0'), policy('1.2.0', '1.5.0'))).toBe(false);
    expect(blocksMoreUsers(policy('1.2.0', '1.5.0'), policy('1.2.0', '1.5.0'))).toBe(false);
  });
});

describe('policyDirty and trimPolicy', () => {
  it('trims spaces from every field', () => {
    expect(trimPolicy(policy(' 1.0.0 ', ' 1.5.0 ', ' https://play.google.com/x '))).toEqual(policy('1.0.0', '1.5.0', 'https://play.google.com/x'));
  });

  it('is not dirty when only spaces differ', () => {
    expect(policyDirty(policy(' 1.0.0', '1.5.0 '), policy('1.0.0', '1.5.0'))).toBe(false);
  });

  it('is dirty when a value really changed', () => {
    expect(policyDirty(policy('1.1.0', '1.5.0'), policy('1.0.0', '1.5.0'))).toBe(true);
  });
});
