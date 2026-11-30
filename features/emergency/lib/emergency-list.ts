import type { EmergencyStationStatus } from '../types/emergency.types';

// The reason rule matches the backend: 3 to 500 characters after trimming.
export const REASON_MIN = 3;
export const REASON_MAX = 500;

export type EmergencyFilter = '' | 'emergency' | 'normal';

/** What is wrong with the reason, in words for the admin, or null when it is fine. */
export function reasonProblem(reason: string): string | null {
  const length = reason.trim().length;
  if (length < REASON_MIN) return `Enter at least ${REASON_MIN} characters.`;
  if (length > REASON_MAX) return `Use ${REASON_MAX} characters or fewer.`;
  return null;
}

export function countStations(stations: readonly EmergencyStationStatus[]): { total: number; inEmergency: number; normal: number } {
  const inEmergency = stations.filter((s) => s.is_emergency).length;
  return { total: stations.length, inEmergency, normal: stations.length - inEmergency };
}

/** Filters and searches, then lists stations in emergency first and the rest by name. */
export function filterStations(stations: readonly EmergencyStationStatus[], filter: EmergencyFilter, query: string): EmergencyStationStatus[] {
  const q = query.trim().toLowerCase();
  return stations
    .filter((s) => (filter === 'emergency' ? s.is_emergency : filter === 'normal' ? !s.is_emergency : true))
    .filter((s) => q === '' || s.station_name.toLowerCase().includes(q) || s.station_city.toLowerCase().includes(q))
    .sort((a, b) => Number(b.is_emergency) - Number(a.is_emergency) || a.station_name.localeCompare(b.station_name));
}

/** How far through the hold the admin is, 0 to 100. */
export function holdProgress(elapsedMs: number, holdSeconds: number): number {
  if (elapsedMs <= 0) return 0;
  return Math.min(100, (elapsedMs / (holdSeconds * 1000)) * 100);
}

/** Whole seconds still to hold, rounded up. */
export function secondsLeft(progress: number, holdSeconds: number): number {
  return Math.max(0, Math.ceil(holdSeconds - (progress / 100) * holdSeconds));
}

/** A status such as "in_use" as readable text: "In use". */
export function statusLabel(status: string): string {
  const text = status.replace(/_/g, ' ').trim();
  if (text === '') return 'Unknown';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readable(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/** The message from a failed response. The backend sends { error: { code, message } }; older routes send a plain string. */
export function apiErrorMessage(body: unknown, status: number): string {
  if (isRecord(body)) {
    const error = body['error'];
    const direct = readable(error);
    if (direct) return direct;
    if (isRecord(error)) {
      const nested = readable(error['message']);
      if (nested) return nested;
    }
    const top = readable(body['message']);
    if (top) return top;
  }
  return `Request failed (${status})`;
}
