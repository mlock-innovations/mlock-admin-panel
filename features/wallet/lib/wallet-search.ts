const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Only digits, plus, spaces, dashes, dots and brackets: what a typed phone number looks like.
const PHONE_CHARACTERS = /^[+\d\s().-]+$/;
const MIN_SEARCH_LENGTH = 2;

export type WalletQuery =
  | { kind: 'idle' }
  | { kind: 'short' }
  | { kind: 'userId'; userId: string }
  | { kind: 'search'; term: string };

export function isUuid(text: string): boolean {
  return UUID_PATTERN.test(text);
}

// Decides what the search box does with what was typed:
// nothing, ask for more, open a pasted user id, or search the users list.
// A phone number is cleaned first, because stored numbers look like "+919999999999".
export function classifyWalletQuery(raw: string): WalletQuery {
  const text = raw.trim();
  if (text === '') return { kind: 'idle' };
  if (isUuid(text)) return { kind: 'userId', userId: text };

  const term = PHONE_CHARACTERS.test(text) ? text.replace(/[\s().-]/g, '') : text;
  if (term.length < MIN_SEARCH_LENGTH) return { kind: 'short' };
  return { kind: 'search', term };
}
