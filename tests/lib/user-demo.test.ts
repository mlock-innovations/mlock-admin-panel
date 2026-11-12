import { describe, expect, it } from 'vitest';
import { isDemoUser } from '../../features/users/lib/user-display';

describe('isDemoUser', () => {
  it('is true only when the server says the user is a demo user', () => {
    expect(isDemoUser({ is_demo: true })).toBe(true);
  });

  it('is false for an ordinary user', () => {
    expect(isDemoUser({ is_demo: false })).toBe(false);
  });

  it('is false when the server did not send the flag', () => {
    expect(isDemoUser({})).toBe(false);
  });

  it('is false for a missing value, never guessing', () => {
    expect(isDemoUser({ is_demo: null })).toBe(false);
  });
});
