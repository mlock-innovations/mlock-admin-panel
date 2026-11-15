// Rules for moving a station to "deleted" (a recoverable soft delete).
// Pure functions only, so they can be tested without React or the network.

/** Same minimum the backend enforces on the delete reason. */
export const MIN_DELETE_REASON_LENGTH = 3;

/** The reason exactly as it is sent to the backend (no stray spaces). */
export function cleanReason(reason: string): string {
  return reason.trim();
}

export function isReasonValid(reason: string): boolean {
  return cleanReason(reason).length >= MIN_DELETE_REASON_LENGTH;
}

/**
 * True when the admin typed the station's name correctly.
 * Surrounding spaces are ignored; capital letters must match.
 * A station with an empty name can never be matched.
 */
export function nameMatches(typedName: string, stationName: string): boolean {
  const expected = stationName.trim();
  if (expected.length === 0) return false;
  return typedName.trim() === expected;
}

export interface DeleteConfirmInput {
  typedName: string;
  stationName: string;
  reason: string;
}

/** The "Move to deleted" button is enabled only when this is true. */
export function canConfirmDelete(input: DeleteConfirmInput): boolean {
  return nameMatches(input.typedName, input.stationName) && isReasonValid(input.reason);
}
