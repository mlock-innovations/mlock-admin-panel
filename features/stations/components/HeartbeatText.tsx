import ToneTag from '@/components/shared/ToneTag';
import { describeHeartbeat } from '../lib/heartbeat';
import type { Station } from '../types/station.types';

export function HeartbeatText({ station }: { station: Station }) {
  const heartbeat = describeHeartbeat(station.last_heartbeat_at, station.status);
  return <ToneTag tone={heartbeat.tone}>{heartbeat.text}</ToneTag>;
}
