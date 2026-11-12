import type { OperatingHours } from '../types/station-record.types';

const DAY_KEYS: ReadonlyArray<keyof OperatingHours> = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

// One plain line describing the week's opening hours, for summaries.
export function summarizeHours(hours: OperatingHours): string {
  const days = DAY_KEYS.map((key) => hours[key]);
  const open = days.filter((day) => !day.closed);
  if (open.length === 0) return 'Closed every day';

  const first = open[0];
  const allSame = open.every((day) => day.open === first.open && day.close === first.close);
  if (!allSame) return 'Hours vary by day';

  const closedDays = days.length - open.length;
  if (closedDays === 0) return `Every day, ${first.open} \u2013 ${first.close}`;
  return `${first.open} \u2013 ${first.close}, closed ${closedDays} day${closedDays !== 1 ? 's' : ''}`;
}
