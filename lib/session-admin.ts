import type { AdminTokenPayload } from '@/lib/auth';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Turns the backend's "who am I" answer into the shape the panel uses, keeping ONLY the five fields
 * the panel needs. Anything unexpected makes it return null (the caller then refuses), never a guess.
 */
export function toSessionAdmin(data: unknown): AdminTokenPayload | null {
  if (!isRecord(data)) return null;
  const { id, name, email, roleName, permissions } = data;
  if (typeof id !== 'string' || typeof name !== 'string' || typeof email !== 'string' || typeof roleName !== 'string') {
    return null;
  }
  if (!isRecord(permissions)) return null;
  return { adminId: id, name, email, role: roleName, permissions: permissions as Record<string, string[]> };
}
