import type { DayHours, OperatingHours } from '../types/station-record.types';

export const DAYS: ReadonlyArray<readonly [keyof OperatingHours, string]> = [
  ['monday', 'Monday'],
  ['tuesday', 'Tuesday'],
  ['wednesday', 'Wednesday'],
  ['thursday', 'Thursday'],
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['sunday', 'Sunday'],
];

const DEFAULT_HOURS: DayHours = { open: '06:00', close: '22:00', closed: false };

// A fresh object every call, so editing one day never changes another.
export function defaultOperatingHours(): OperatingHours {
  return {
    monday: { ...DEFAULT_HOURS },
    tuesday: { ...DEFAULT_HOURS },
    wednesday: { ...DEFAULT_HOURS },
    thursday: { ...DEFAULT_HOURS },
    friday: { ...DEFAULT_HOURS },
    saturday: { ...DEFAULT_HOURS },
    sunday: { ...DEFAULT_HOURS },
  };
}

export function formatDayHours(day: DayHours | undefined): string {
  if (!day) return '\u2014';
  if (day.closed) return 'Closed';
  return `${day.open} \u2013 ${day.close}`;
}

const DAY_KEYS: ReadonlyArray<keyof OperatingHours> = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Which day of the week a date falls on, by the clock of the browser it runs in.
export function dayKeyFor(date: Date): keyof OperatingHours {
  return DAY_KEYS[date.getDay()];
}
