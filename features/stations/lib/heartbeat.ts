import { HEARTBEAT_STALE_MINUTES } from '@/utils/constants';
import type { Tone } from '@/components/shared/tone';

export interface HeartbeatInfo {
  text: string;
  tone: Tone;
}

// Describes when a station last reported in.
// Only an active station is expected to report, so only an active station is shown in warning or danger colours.
// An inactive or in-maintenance station that is quiet is simply shown calmly.
export function describeHeartbeat(
  lastHeartbeatAt: string | null,
  stationStatus: string,
  now: number = Date.now(),
): HeartbeatInfo {
  const watched = stationStatus === 'active';

  if (!lastHeartbeatAt) {
    return watched ? { text: 'Never', tone: 'danger' } : { text: 'Never connected', tone: 'neutral' };
  }

  const time = new Date(lastHeartbeatAt).getTime();
  if (Number.isNaN(time)) return { text: 'Unknown', tone: 'neutral' };

  const minutes = Math.max(0, Math.floor((now - time) / 60000));
  if (minutes < HEARTBEAT_STALE_MINUTES) return { text: `${minutes}m ago`, tone: 'success' };

  const stale: Tone = watched ? 'warning' : 'neutral';
  const late: Tone = watched ? 'danger' : 'neutral';
  if (minutes < 60) return { text: `${minutes}m ago`, tone: stale };

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { text: `${hours}h ago`, tone: late };
  return { text: `${Math.floor(hours / 24)}d ago`, tone: late };
}
