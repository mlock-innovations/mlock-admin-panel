import { describe, expect, it } from 'vitest';
import { readInviteToken } from '@/lib/security/invite-token';

describe('readInviteToken', () => {
  it('reads a plain token', () => {
    expect(readInviteToken('#token=abc123')).toBe('abc123');
  });

  it('works without the leading #', () => {
    expect(readInviteToken('token=abc123')).toBe('abc123');
  });

  it('decodes percent-encoded characters', () => {
    expect(readInviteToken('#token=a%2Fb%3D')).toBe('a/b=');
  });

  it('keeps a plus sign as a plus sign', () => {
    expect(readInviteToken('#token=a+b')).toBe('a+b');
  });

  it('finds the token among other parts', () => {
    expect(readInviteToken('#x=1&token=abc123&y=2')).toBe('abc123');
  });

  it('returns null when there is no token', () => {
    expect(readInviteToken('')).toBeNull();
    expect(readInviteToken('#other=1')).toBeNull();
  });

  it('returns null for an empty token', () => {
    expect(readInviteToken('#token=')).toBeNull();
  });

  it('returns null for a token that is only spaces', () => {
    expect(readInviteToken('#token=%20%20')).toBeNull();
  });

  it('returns null for a broken percent sequence instead of throwing', () => {
    expect(readInviteToken('#token=%E0%A4%A')).toBeNull();
  });

  it('returns null for an unreasonably long token', () => {
    expect(readInviteToken(`#token=${'a'.repeat(1025)}`)).toBeNull();
  });
});
