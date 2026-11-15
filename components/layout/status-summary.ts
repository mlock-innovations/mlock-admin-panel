import type { Tone } from '@/components/shared/tone';

export interface StatusLine {
  text: string;
  tone: Tone;
}

/** The emergency line of the sidebar status card. */
export function emergencyLine(count: number): StatusLine {
  if (count <= 0) return { text: 'No station in emergency', tone: 'success' };
  return { text: count === 1 ? '1 station in emergency' : `${count} stations in emergency`, tone: 'danger' };
}

/** The alerts line of the sidebar status card. The tone is the Alerts badge's own tone, so the dot and the badge match. */
export function alertsLine(count: number, tone: Tone = 'warning'): StatusLine {
  if (count <= 0) return { text: 'No open alerts', tone: 'success' };
  return { text: count === 1 ? '1 open alert' : `${count} open alerts`, tone };
}

/** A count for a small badge. Anything above 99 reads 99+. */
export function badgeText(count: number): string {
  return count > 99 ? '99+' : String(count);
}
