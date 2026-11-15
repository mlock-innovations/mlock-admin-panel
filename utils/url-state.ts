/**
 * Helpers for keeping page state (which record is open, which tab is shown)
 * in the URL, so a refresh or the browser's Back button restores it.
 */

export type ParamUpdates = Record<string, string | null>;

/**
 * Builds the next URL from the current query string.
 * A string value sets the parameter, null removes it, and every other
 * parameter is kept as it was.
 */
export function withParams(pathname: string, currentSearch: string, updates: ParamUpdates): string {
  const params = new URLSearchParams(currentSearch);
  for (const [key, value] of Object.entries(updates)) {
    if (value === null) params.delete(key);
    else params.set(key, value);
  }
  const query = params.toString();
  return query === '' ? pathname : `${pathname}?${query}`;
}

/** Returns the value when it is one of the allowed choices, otherwise the fallback. */
export function readChoice<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

/** Name of the URL parameter that holds the selected tab. */
export const TAB_PARAM = 'tab';
