// ─── User display helpers ─────────────────────────────────────────────────────
// Pure functions behind the Users page. No React, no network, so they can be
// tested directly. Some accounts never finish sign-up and have no name or
// phone; these helpers give those a clear label instead of "null" or a blank.

export const UNNAMED_USER_LABEL = 'Unnamed user';
export const NO_PHONE_LABEL = 'No phone';

type MaybeText = string | null | undefined;

function clean(value: MaybeText): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** True when the user has a real name. */
export function hasUserName(fullName: MaybeText): boolean {
  return clean(fullName) !== '';
}

/** The user's name, or "Unnamed user" when they never gave one. */
export function userDisplayName(fullName: MaybeText): string {
  const name = clean(fullName);
  return name === '' ? UNNAMED_USER_LABEL : name;
}

/** True when the user has a phone number on file. */
export function hasUserPhone(phone: MaybeText): boolean {
  return clean(phone) !== '';
}

/** The phone number, or "No phone" when there is none. */
export function userPhoneLabel(phone: MaybeText): string {
  const value = clean(phone);
  return value === '' ? NO_PHONE_LABEL : value;
}

/**
 * Up to two capital letters for the round avatar: first letter of the first
 * and last word. "?" when the user has no name.
 */
export function userInitials(fullName: MaybeText): string {
  const words = clean(fullName).split(/\s+/).filter((w) => w !== '');
  const first = words[0];
  if (first === undefined) return '?';
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  const firstLetter = Array.from(first)[0] ?? '';
  const lastLetter = last === undefined ? '' : (Array.from(last)[0] ?? '');
  return `${firstLetter}${lastLetter}`.toUpperCase();
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const RELATIVE_WINDOW_DAYS = 30;

/**
 * "Just now", "5 min ago", "3 hrs ago", "2 days ago". Returns null when the
 * time is missing or invalid, or older than 30 days (the caller then shows a
 * full date instead). Times slightly in the future count as "Just now".
 */
export function relativeAgo(iso: MaybeText, now: Date): string | null {
  const text = clean(iso);
  if (text === '') return null;
  const then = new Date(text).getTime();
  if (Number.isNaN(then)) return null;

  const diff = now.getTime() - then;
  if (diff < MINUTE_MS) return 'Just now';
  if (diff < HOUR_MS) return `${Math.floor(diff / MINUTE_MS)} min ago`;
  if (diff < DAY_MS) {
    const hours = Math.floor(diff / HOUR_MS);
    return `${hours} ${hours === 1 ? 'hr' : 'hrs'} ago`;
  }
  const days = Math.floor(diff / DAY_MS);
  if (days > RELATIVE_WINDOW_DAYS) return null;
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

const RUPEE_AMOUNT = /^(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Turns what an admin typed in a rupee box ("50", "50.5", "50.25") into whole
 * paise (5000, 5050, 5025) using only string and integer maths, never floats.
 * Returns null for anything that is not a positive amount with at most two
 * decimal places.
 */
export function rupeesToPaise(input: string): number | null {
  const match = RUPEE_AMOUNT.exec(input.trim());
  if (match === null) return null;
  const rupeesPart = match[1] ?? '';
  const fractionPart = (match[2] ?? '').padEnd(2, '0');
  const paise = Number(rupeesPart) * 100 + Number(fractionPart);
  if (!Number.isSafeInteger(paise) || paise <= 0) return null;
  return paise;
}

/** The demo account used for app store review. The server flags it, so renaming it cannot hide it. */
export function isDemoUser(user: { readonly is_demo?: boolean | null }): boolean {
  return user.is_demo === true;
}

/** The customer asked to delete the account and it is waiting out its grace period. The server sends the date, so the panel never guesses. */
export function isDeletionPending(user: { readonly deletion_scheduled_for?: string | null }): boolean {
  return typeof user.deletion_scheduled_for === 'string' && user.deletion_scheduled_for.length > 0;
}
