import { describe, it, expect } from 'vitest';
import { describeHeartbeat } from '@/features/stations/lib/heartbeat';
import { HEARTBEAT_STALE_MINUTES } from '@/utils/constants';

const NOW = Date.parse('2026-10-13T12:00:00Z');
const ago = (minutes: number): string => new Date(NOW - minutes * 60000).toISOString();

describe('describeHeartbeat', () => {
  it('relies on the stale limit being under an hour', () => {
    expect(HEARTBEAT_STALE_MINUTES).toBeGreaterThan(0);
    expect(HEARTBEAT_STALE_MINUTES).toBeLessThan(60);
  });
  it('shows red "Never" for an active station that never reported', () => {
    expect(describeHeartbeat(null, 'active', NOW)).toEqual({ text: 'Never', tone: 'danger' });
  });
  it('shows a calm "Never connected" for an inactive station', () => {
    expect(describeHeartbeat(null, 'inactive', NOW)).toEqual({ text: 'Never connected', tone: 'neutral' });
  });
  it('shows success for a fresh heartbeat', () => {
    const minutes = Math.max(0, HEARTBEAT_STALE_MINUTES - 1);
    expect(describeHeartbeat(ago(minutes), 'active', NOW)).toEqual({ text: `${minutes}m ago`, tone: 'success' });
  });
  it('warns for an active station that has gone quiet', () => {
    expect(describeHeartbeat(ago(HEARTBEAT_STALE_MINUTES), 'active', NOW).tone).toBe('warning');
  });
  it('stays calm for a quiet inactive station', () => {
    expect(describeHeartbeat(ago(HEARTBEAT_STALE_MINUTES), 'inactive', NOW).tone).toBe('neutral');
  });
  it('shows hours with danger for an active station', () => {
    expect(describeHeartbeat(ago(185), 'active', NOW)).toEqual({ text: '3h ago', tone: 'danger' });
  });
  it('shows days after 24 hours', () => {
    expect(describeHeartbeat(ago(60 * 49), 'active', NOW)).toEqual({ text: '2d ago', tone: 'danger' });
  });
  it('shows Unknown for a date that cannot be read', () => {
    expect(describeHeartbeat('not-a-date', 'active', NOW)).toEqual({ text: 'Unknown', tone: 'neutral' });
  });
});
