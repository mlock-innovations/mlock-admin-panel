// ─── Lockers summary cards ────────────────────────────────────────────────────
// Pure logic for the cards at the top of the Lockers page. They describe the
// station that is currently selected, worked out from the lockers already
// loaded, so they always agree with the tiles below. No React, no network.

import type { Tone } from '../../../components/shared/tone';
import { percentOf } from '../../../lib/percent';

export interface StatLocker {
  status: string;
  door_status: string | null;
}

export type LockerStatKey = 'total' | 'available' | 'occupied' | 'unavailable' | 'doorOpen';

export interface LockerStat {
  key: LockerStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

export function buildLockerStats(lockers: ReadonlyArray<StatLocker>): LockerStat[] {
  const total = lockers.length;
  const count = (status: string): number => lockers.filter((locker) => locker.status === status).length;
  const available = count('available');
  const occupied = count('occupied');
  const maintenance = count('maintenance');
  const offline = count('offline');
  const doorOpen = lockers.filter((locker) => locker.door_status === 'open').length;
  const unavailable = maintenance + offline;

  return [
    {
      key: 'total',
      label: 'Total lockers',
      value: String(total),
      caption: total === 0 ? 'No lockers at this station' : 'At this station',
      tone: 'info',
    },
    {
      key: 'available',
      label: 'Available',
      value: String(available),
      caption: `${percentOf(available, total)}% of lockers`,
      tone: available > 0 ? 'success' : total > 0 ? 'warning' : 'neutral',
    },
    {
      key: 'occupied',
      label: 'Occupied',
      value: String(occupied),
      caption: `${percentOf(occupied, total)}% of lockers`,
      tone: 'info',
    },
    {
      key: 'unavailable',
      label: 'Maintenance or offline',
      value: String(unavailable),
      caption: unavailable === 0 ? 'All lockers in service' : `${maintenance} maintenance, ${offline} offline`,
      tone: offline > 0 ? 'danger' : maintenance > 0 ? 'warning' : 'success',
    },
    {
      key: 'doorOpen',
      label: 'Door open',
      value: String(doorOpen),
      caption: doorOpen > 0 ? 'Check these lockers' : 'All doors closed',
      tone: doorOpen > 0 ? 'warning' : 'success',
    },
  ];
}
