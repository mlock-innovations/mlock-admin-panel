interface LooseBody {
  error?: unknown;
  message?: unknown;
}

function isLooseBody(value: unknown): value is LooseBody {
  return typeof value === 'object' && value !== null;
}

function readText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

// Pulls a readable message out of whatever error body the backend sent: { error: { message } }, { error: "text" } or { message }.
// When there is nothing readable, the fallback is returned.
export function backendErrorMessage(body: unknown, fallback: string): string {
  if (!isLooseBody(body)) return fallback;
  const plain = readText(body.error);
  if (plain) return plain;
  if (isLooseBody(body.error)) {
    const nested = readText(body.error.message);
    if (nested) return nested;
  }
  return readText(body.message) ?? fallback;
}
