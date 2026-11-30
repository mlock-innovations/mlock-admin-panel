// How many transactions the Wallet page asks for at a time.
export const WALLET_PAGE_SIZE = 50;
// The most the admin proxy will pass on to the backend in one request.
export const WALLET_MAX_PAGE_SIZE = 100;

const DIGITS_ONLY = /^\d+$/;

// Builds the "?limit=..&offset=.." part of the wallet request from raw URL values.
// A value is passed on only when it is plain digits (and, for limit, within range),
// so odd input like "abc", "-5", "1.5" or "1e2" is dropped and never reaches the backend.
export function buildPageQuery(limitRaw: string | null, offsetRaw: string | null): string {
  const parts: string[] = [];

  if (limitRaw !== null && DIGITS_ONLY.test(limitRaw)) {
    const limit = Number(limitRaw);
    if (limit >= 1 && limit <= WALLET_MAX_PAGE_SIZE) parts.push(`limit=${limit}`);
  }

  if (offsetRaw !== null && DIGITS_ONLY.test(offsetRaw)) {
    const offset = Number(offsetRaw);
    if (Number.isSafeInteger(offset)) parts.push(`offset=${offset}`);
  }

  return parts.length === 0 ? '' : `?${parts.join('&')}`;
}
