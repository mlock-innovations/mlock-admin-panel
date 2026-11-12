import { describe, expect, it } from 'vitest';
import { lastSignInLabel } from '@/features/roles/lib/admin-sign-in';

const NOW = new Date('2026-10-21T10:00:00Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

describe('lastSignInLabel', () => {
  it('says Never when the admin has not signed in yet', () => {
    expect(lastSignInLabel(null, NOW)).toBe('Never');
  });

  it('says Just now within the first minute', () => {
    expect(lastSignInLabel(ago(30_000), NOW)).toBe('Just now');
  });

  it('counts minutes', () => {
    expect(lastSignInLabel(ago(MINUTE), NOW)).toBe('1 minute ago');
    expect(lastSignInLabel(ago(5 * MINUTE), NOW)).toBe('5 minutes ago');
  });

  it('counts hours', () => {
    expect(lastSignInLabel(ago(HOUR), NOW)).toBe('1 hour ago');
    expect(lastSignInLabel(ago(3 * HOUR), NOW)).toBe('3 hours ago');
  });

  it('counts days', () => {
    expect(lastSignInLabel(ago(DAY), NOW)).toBe('1 day ago');
    expect(lastSignInLabel(ago(2 * DAY), NOW)).toBe('2 days ago');
  });

  it('counts months once 30 days have passed', () => {
    expect(lastSignInLabel(ago(30 * DAY), NOW)).toBe('1 month ago');
    expect(lastSignInLabel(ago(65 * DAY), NOW)).toBe('2 months ago');
  });

  it('counts years once 365 days have passed', () => {
    expect(lastSignInLabel(ago(365 * DAY), NOW)).toBe('1 year ago');
    expect(lastSignInLabel(ago(800 * DAY), NOW)).toBe('2 years ago');
  });

  it('treats a time slightly in the future (clock difference) as Just now', () => {
    expect(lastSignInLabel(ago(-2 * MINUTE), NOW)).toBe('Just now');
  });

  it('says Unknown when the value is not a date', () => {
    expect(lastSignInLabel('not a date', NOW)).toBe('Unknown');
  });
});
