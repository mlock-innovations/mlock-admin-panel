const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function ago(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`;
}

/** "Never", "Just now", "5 minutes ago", "3 days ago", "2 months ago"... for the last time an admin signed in. */
export function lastSignInLabel(lastLoginAt: string | null, now: Date): string {
  if (lastLoginAt === null) return 'Never';
  const then = new Date(lastLoginAt).getTime();
  if (Number.isNaN(then)) return 'Unknown';
  const elapsed = now.getTime() - then;
  if (elapsed < MINUTE) return 'Just now';
  if (elapsed < HOUR) return ago(Math.floor(elapsed / MINUTE), 'minute');
  if (elapsed < DAY) return ago(Math.floor(elapsed / HOUR), 'hour');
  const days = Math.floor(elapsed / DAY);
  if (days < 30) return ago(days, 'day');
  if (days < 365) return ago(Math.floor(days / 30), 'month');
  return ago(Math.floor(days / 365), 'year');
}
