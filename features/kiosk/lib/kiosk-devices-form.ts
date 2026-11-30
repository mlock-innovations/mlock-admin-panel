/** What the Register and Revoke forms check before anything is sent. The limits match the server's. */
const NAME_MIN = 2;
const NAME_MAX = 100;
const REASON_MIN = 5;

export type FormCheck = { ok: true; value: string } | { ok: false; problem: string };

/** A screen name of 2 to 100 characters, counted after the spaces around it are removed. */
export function validateKioskName(raw: string): FormCheck {
  const name = raw.trim();
  if (name.length < NAME_MIN || name.length > NAME_MAX) return { ok: false, problem: 'Enter a name of 2 to 100 characters.' };
  return { ok: true, value: name };
}

/** A reason of at least 5 characters, counted after the spaces around it are removed. */
export function validateRevokeReason(raw: string): FormCheck {
  const reason = raw.trim();
  if (reason.length < REASON_MIN) return { ok: false, problem: 'Enter a reason of at least 5 characters.' };
  return { ok: true, value: reason };
}
