'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useAlertBadge } from '@/features/alerts/hooks/useAlertBadge';
import type { AlertBadge } from '@/features/alerts/lib/alert-summary';
import { useEmergencyCount } from '@/features/emergency/hooks/useEmergencyCount';
import { useAdmin } from '@/lib/admin-context';
import { canViewPath } from '@/lib/page-access';

interface ShellStatus {
  alerts: AlertBadge | null;
  emergencyCount: number;
}

const ShellStatusContext = createContext<ShellStatus>({ alerts: null, emergencyCount: 0 });

// Asks for the open-alert count and the emergency count once, so the sidebar and the top bar share the same numbers
// instead of each asking on their own. Each is only requested when this person's role may open that page.
export function ShellStatusProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { admin } = useAdmin();
  const mayViewAlerts = admin ? canViewPath(admin.permissions, '/alerts') : false;
  const mayViewEmergency = admin ? canViewPath(admin.permissions, '/emergency') : false;
  const alerts = useAlertBadge(mayViewAlerts);
  const emergencyCount = useEmergencyCount(mayViewEmergency, pathname);
  const value = useMemo<ShellStatus>(() => ({ alerts, emergencyCount }), [alerts, emergencyCount]);
  return <ShellStatusContext.Provider value={value}>{children}</ShellStatusContext.Provider>;
}

export function useShellStatus(): ShellStatus {
  return useContext(ShellStatusContext);
}
