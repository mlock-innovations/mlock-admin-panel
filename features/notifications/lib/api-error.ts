export interface ApiErrorInfo {
  message: string;
  code: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

// Pulls a readable message and an error code out of whatever the server sent back.
// Understands three shapes: the backend's { error: { code, message } },
// our proxies' { error: 'text', code }, and a plain { message }.
export function extractApiError(body: unknown, fallback: string): ApiErrorInfo {
  if (!isRecord(body)) return { message: fallback, code: null };

  const error = body['error'];
  if (isRecord(error)) {
    return {
      message: cleanText(error['message']) ?? fallback,
      code: cleanText(error['code']),
    };
  }

  return {
    message: cleanText(error) ?? cleanText(body['message']) ?? fallback,
    code: cleanText(body['code']),
  };
}
