// Reads the invite token from the part of the link after "#" (the "fragment").
// Browsers never send the fragment to any server, so the token stays out of server logs.
const MAX_TOKEN_LENGTH = 1024;

export function readInviteToken(hash: string): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  for (const part of raw.split('&')) {
    const separator = part.indexOf('=');
    if (separator <= 0 || part.slice(0, separator) !== 'token') continue;
    let value: string;
    try {
      // decodeURIComponent keeps a literal "+" as "+", unlike URLSearchParams which turns it into a space.
      value = decodeURIComponent(part.slice(separator + 1)).trim();
    } catch {
      return null;
    }
    if (!value || value.length > MAX_TOKEN_LENGTH) return null;
    return value;
  }
  return null;
}
