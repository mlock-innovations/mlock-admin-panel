'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AdminTokenPayload } from './auth';

interface AdminContextType {
  admin: AdminTokenPayload | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType>({
  admin: null,
  loading: true,
  logout: async () => {},
});

export function AdminProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminTokenPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.admin) setAdmin(data.admin);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <AdminContext.Provider value={{ admin, loading, logout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}

export function canAccess(
  permissions: Record<string, string[]>,
  resource: string,
  action: string = 'read'
): boolean {
  if ((permissions as Record<string, unknown>)['all'] === true) return true;
  const perms = permissions[resource];
  if (!perms) return false;
  return perms.includes(action) || perms.includes('*');
}
