import { describe, expect, it } from 'vitest';
import { isDeletionPending } from '../../features/users/lib/user-display';

describe('isDeletionPending', () => {
  it('is true when the server sent a scheduled deletion date', () => {
    expect(isDeletionPending({ deletion_scheduled_for: '2030-01-01T00:00:00.000Z' })).toBe(true);
  });

  it('is false when the date is null', () => {
    expect(isDeletionPending({ deletion_scheduled_for: null })).toBe(false);
  });

  it('is false when the server did not send the field', () => {
    expect(isDeletionPending({})).toBe(false);
  });

  it('is false for an empty string, never guessing', () => {
    expect(isDeletionPending({ deletion_scheduled_for: '' })).toBe(false);
  });
});
