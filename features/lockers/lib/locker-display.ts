// ─── Locker display helpers ───────────────────────────────────────────────────
// Pure logic for how a locker is shown: the colour of each status and door state,
// the labels, and the status filter chips. No React, no network, so it can be
// tested directly.

import type { Tone } from '../../../components/shared/tone';

export const LOCKER_STATUSES = ['available', 'occupied', 'reserved', 'maintenance', 'offline'] as const;
export type LockerStatus = (typeof LOCKER_STATUSES)[number];

/** The statuses an admin may set by hand. Occupied and reserved belong to real bookings. */
export const ADMIN_SETTABLE_STATUSES = ['available', 'maintenance', 'offline'] as const;

const DASH = '\u2014';

export function lockerStatusTone(status: string): Tone {
  switch (status) {
    case 'available':
      return 'success';
    case 'occupied':
      return 'info';
    case 'maintenance':
      return 'warning';
    case 'offline':
      return 'danger';
    default:
      return 'neutral';
  }
}

/** Closed is fine, open needs a look, unknown (or no reading yet) is just grey. */
export function doorTone(door: string | null): Tone {
  switch (door) {
    case 'closed':
      return 'success';
    case 'open':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function capitalise(text: string): string {
  return text === '' ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

export function doorLabel(door: string | null): string {
  return door ? capitalise(door) : DASH;
}

export function sizeLabel(size: string | null): string {
  return size ? capitalise(size) : DASH;
}

/** Width x height x depth, or a dash when any measurement is missing. */
export function dimensionsLabel(widthCm: number | null, heightCm: number | null, depthCm: number | null): string {
  if (widthCm == null || heightCm == null || depthCm == null) return DASH;
  if (widthCm <= 0 || heightCm <= 0 || depthCm <= 0) return DASH;
  return `${widthCm}\u00d7${heightCm}\u00d7${depthCm} cm`;
}

export function positionLabel(row: number | null, column: number | null): string {
  if (row == null || column == null) return DASH;
  return `Row ${row}, Col ${column}`;
}

export interface LockerChip {
  value: string;
  label: string;
  count: number;
  tone?: Tone;
}

/** "All" first, then every status in a fixed order, each with how many lockers have it. */
export function buildLockerStatusChips(lockers: ReadonlyArray<{ status: string }>): LockerChip[] {
  const counts = new Map<string, number>();
  for (const locker of lockers) counts.set(locker.status, (counts.get(locker.status) ?? 0) + 1);
  return [
    { value: '', label: 'All', count: lockers.length },
    ...LOCKER_STATUSES.map((status) => ({
      value: status,
      label: capitalise(status),
      count: counts.get(status) ?? 0,
      tone: lockerStatusTone(status),
    })),
  ];
}

interface SortableLocker {
  locker_number: string;
  row_position: number | null;
  column_position: number | null;
}

/**
 * Orders lockers the way they sit in the station: row by row, left to right.
 * Lockers with no full position go last. Ties are broken by locker number, so
 * L2 comes before L10. Returns a new array and leaves the original alone.
 */
export function sortLockersByPosition<T extends SortableLocker>(lockers: readonly T[]): T[] {
  return [...lockers].sort((a, b) => {
    const aRow = a.row_position;
    const aCol = a.column_position;
    const bRow = b.row_position;
    const bCol = b.column_position;
    const aPlaced = aRow != null && aCol != null;
    const bPlaced = bRow != null && bCol != null;
    if (aPlaced && !bPlaced) return -1;
    if (!aPlaced && bPlaced) return 1;
    if (aRow != null && aCol != null && bRow != null && bCol != null) {
      if (aRow !== bRow) return aRow - bRow;
      if (aCol !== bCol) return aCol - bCol;
    }
    return a.locker_number.localeCompare(b.locker_number, undefined, { numeric: true });
  });
}
