'use client';

import { HEARTBEAT_STALE_MINUTES } from '@/utils/constants';

interface StationHeartbeatProps {
  lastHeartbeatAt: string | null;
}

function getHeartbeatLabel(iso: string | null): { text: string; color: string } {
  if (!iso) return { text: 'Never', color: '#ff6b6b' };
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < HEARTBEAT_STALE_MINUTES) return { text: `${minutes}m ago`, color: '#30d158' };
  if (minutes < 60) return { text: `${minutes}m ago`, color: '#ff9f0a' };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { text: `${hours}h ago`, color: '#ff6b6b' };
  return { text: `${Math.floor(hours / 24)}d ago`, color: '#ff6b6b' };
}

export function StationHeartbeat({ lastHeartbeatAt }: StationHeartbeatProps) {
  const hb = getHeartbeatLabel(lastHeartbeatAt);
  return (
    <span style={{ fontSize: '12px', color: hb.color, fontWeight: '500' }}>
      {hb.text}
    </span>
  );
}

export { getHeartbeatLabel };
