'use client';

import { usePathname } from 'next/navigation';
import ThemeToggle from '@/components/ThemeToggle';
import { useAdmin } from '@/lib/admin-context';
import { canViewPath } from '@/lib/page-access';
import { breadcrumbsFor } from './nav-config';
import { useShellStatus } from './ShellStatus';
import { AlertsBell } from './topbar/AlertsBell';
import { BackButton } from './topbar/BackButton';
import { Breadcrumbs } from './topbar/Breadcrumbs';
import { ProfileMenu } from './topbar/ProfileMenu';
import './topbar/topbar.css';

export default function TopBar() {
  const pathname = usePathname();
  const { admin, logout } = useAdmin();
  const { alerts } = useShellStatus();
  // Only show the bell to roles that may open the Alerts page.
  const showBell = admin ? canViewPath(admin.permissions, '/alerts') : false;

  return (
    <header className="mlock-topbar">
      <div className="flex min-w-0 items-center gap-2">
        <BackButton />
        <Breadcrumbs crumbs={breadcrumbsFor(pathname)} />
      </div>
      <div className="mlock-topbar__actions">
        <ThemeToggle />
        {showBell && <AlertsBell badge={alerts} />}
        {admin && (
          <ProfileMenu
            name={admin.name}
            role={admin.role}
            onLogout={() => {
              void logout();
            }}
          />
        )}
      </div>
    </header>
  );
}
