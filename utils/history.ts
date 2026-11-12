/**
 * Decides whether the browser has an earlier page to go back to.
 * The Navigation API (Chrome-based browsers) knows exactly; where it is
 * missing, more than one history entry is the best available guess.
 */
export function resolveCanGoBack(navigationCanGoBack: boolean | undefined, historyLength: number): boolean {
  if (typeof navigationCanGoBack === 'boolean') return navigationCanGoBack;
  return historyLength > 1;
}
