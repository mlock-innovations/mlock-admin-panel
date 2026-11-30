/**
 * Deep links between admin pages.
 *
 * A "deep link" is a URL that opens a list page with one record's detail
 * panel already open, e.g. /users?open=<userId>. Keeping the URL format in
 * this one file means the page that creates a link and the page that reads
 * it can never disagree.
 */

const OPEN_PARAM = 'open';
const STATION_PARAM = 'station';

/** Link to the Users page with this user's detail panel open. */
export function userDetailHref(userId: string): string {
  return `/users?${OPEN_PARAM}=${encodeURIComponent(userId)}`;
}

/**
 * Link to the Lockers page with this station selected and this locker's
 * detail panel open. The Lockers page is organised per station, so both ids
 * are needed for the grid behind the panel to show the right locker.
 */
export function lockerDetailHref(stationId: string, lockerId: string): string {
  return `/lockers?${STATION_PARAM}=${encodeURIComponent(stationId)}&${OPEN_PARAM}=${encodeURIComponent(lockerId)}`;
}

/** Link to the Stations page with this station's detail panel open. */
export function stationDetailHref(stationId: string): string {
  return `/stations?${OPEN_PARAM}=${encodeURIComponent(stationId)}`;
}

/** Link to the Wallet page with this user's wallet panel open. */
export function walletHref(userId: string): string {
  return `/wallet?${OPEN_PARAM}=${encodeURIComponent(userId)}`;
}

/** Link to the Bookings page with this booking's detail panel open. */
export function bookingDetailHref(bookingId: string): string {
  return `/bookings?${OPEN_PARAM}=${encodeURIComponent(bookingId)}`;
}

/** Link to the Payments page with this payment's detail panel open. */
export function paymentDetailHref(paymentId: string): string {
  return `/payments?${OPEN_PARAM}=${encodeURIComponent(paymentId)}`;
}

/**
 * Reads a record id out of a URL parameter value (the `open` or `station`
 * parameter). Returns null when the parameter is missing or blank, so
 * callers can treat "nothing to open" as a single case.
 */
export function readOpenId(value: string | null): string | null {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/** Name of the URL parameter, for pages that read it with useSearchParams. */
export const OPEN_QUERY_PARAM = OPEN_PARAM;

/** Name of the station URL parameter used by the Lockers page. */
export const STATION_QUERY_PARAM = STATION_PARAM;
