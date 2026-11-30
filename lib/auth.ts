import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { permissionsAllow } from './page-access';

export const COOKIE_NAME = 'mlock_admin_token';

export interface AdminTokenPayload {
  adminId: string;
  email: string;
  name: string;
  role: string;
  permissions: Record<string, string[]>;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) {
    throw new Error('ADMIN_JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(secret);
}

export async function verifyAdminToken(
  token: string
): Promise<AdminTokenPayload | null> {
  try {
    const secret = getJwtSecret();
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as AdminTokenPayload;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export function hasPermission(
  permissions: Record<string, string[]>,
  resource: string,
  action: string
): boolean {
  return permissionsAllow(permissions, resource, action);
}
