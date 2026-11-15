import type { NotificationTemplate, CreateTemplateInput } from '../types/template.types';
import { extractApiError } from '../lib/api-error';

const TEMPLATES_URL = '/api/admin/notification-templates';

// An error from the templates API with the server's real message, its error code
// (for example TEMPLATE_NAME_EXISTS) and the HTTP status. Status 0 means the
// request never reached the server.
export class TemplateApiError extends Error {
  readonly code: string | null;
  readonly status: number;

  constructor(message: string, code: string | null, status: number) {
    super(message);
    this.name = 'TemplateApiError';
    this.code = code;
    this.status = status;
  }
}

async function send(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new TemplateApiError('Could not reach the server. Check your connection and try again.', 'NETWORK', 0);
  }
}

async function throwIfFailed(res: Response, fallback: string): Promise<void> {
  if (res.status === 401) {
    window.location.href = '/login';
    throw new TemplateApiError('Your session has expired. Sign in again.', 'UNAUTHENTICATED', 401);
  }
  if (res.ok) return;
  const body: unknown = await res.json().catch(() => null);
  const { message, code } = extractApiError(body, fallback);
  throw new TemplateApiError(message, code, res.status);
}

export async function fetchTemplates(): Promise<NotificationTemplate[]> {
  const res = await send(TEMPLATES_URL);
  await throwIfFailed(res, 'Could not load templates.');
  const body: unknown = await res.json().catch(() => null);
  if (!Array.isArray(body)) {
    throw new TemplateApiError('The server sent an unexpected response. Try again.', 'BAD_RESPONSE', res.status);
  }
  return body as NotificationTemplate[];
}

export async function createTemplate(input: CreateTemplateInput): Promise<NotificationTemplate> {
  const res = await send(TEMPLATES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  await throwIfFailed(res, 'Could not save the template.');
  const body: unknown = await res.json().catch(() => null);
  if (typeof body !== 'object' || body === null) {
    throw new TemplateApiError('The server sent an unexpected response. Try again.', 'BAD_RESPONSE', res.status);
  }
  return body as NotificationTemplate;
}

export async function deleteTemplate(templateId: string): Promise<void> {
  const res = await send(`${TEMPLATES_URL}/${encodeURIComponent(templateId)}`, { method: 'DELETE' });
  await throwIfFailed(res, 'Could not delete the template.');
}
