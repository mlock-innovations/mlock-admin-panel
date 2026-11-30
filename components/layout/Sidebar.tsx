'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAdmin } from '@/lib/admin-context';
import { canViewPath } from '@/lib/page-access';
import { isSimulatorAvailable } from '@/features/simulator/api/simulator.api';
import {
  NAV_ITEMS,
  SIMULATOR_ITEM,
  buildNavSections,
  filterNavItems,
  groupOfPath,
  isPathActive,
} from './nav-config';
import { BrandMark } from './BrandMark';
import { useShellStatus } from './ShellStatus';
import { SidebarGroup } from './sidebar/SidebarGroup';
import { SidebarItem, type NavBadge } from './sidebar/SidebarItem';
import { SidebarSearch } from './sidebar/SidebarSearch';
import { SidebarStatus } from './sidebar/SidebarStatus';
import './sidebar/sidebar.css';

export default function Sidebar() {
  const pathname = usePathname();
  const { admin, loading } = useAdmin();
  const { alerts, emergencyCount } = useShellStatus();
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const current = groupOfPath(pathname);
    return current ? { [current]: true } : {};
  });

  // Moving to a page inside a collapsed group opens that group.
  useEffect(() => {
    const current = groupOfPath(pathname);
    if (current) setOpenGroups((prev) => (prev[current] ? prev : { ...prev, [current]: true }));
  }, [pathname]);

  // Development only: ask the backend whether the Locker Simulator exists. In production it answers 404.
  const [simulatorOn, setSimulatorOn] = useState(false);
  // Only ask when this person's role can use it, so people without hardware access do not trigger a refused request.
  const mayProbeSimulator = admin ? canViewPath(admin.permissions, '/simulator') : false;
  useEffect(() => {
    if (!mayProbeSimulator) return;
    let cancelled = false;
    void isSimulatorAvailable().then((available) => {
      if (!cancelled) setSimulatorOn(available);
    });
    return () => {
      cancelled = true;
    };
  }, [mayProbeSimulator]);

  if (loading) {
    return (
      <aside className="mlock-sidebar mlock-sidebar--loading">
        <Loader2 size={20} className="animate-spin" style={{ color: 'var(--c-text-subtle)' }} />
      </aside>
    );
  }

  const permissions = admin?.permissions ?? {};
  const mayViewAlerts = canViewPath(permissions, '/alerts');
  const mayViewEmergency = canViewPath(permissions, '/emergency');
  const visibleItems = (simulatorOn ? [...NAV_ITEMS, SIMULATOR_ITEM] : NAV_ITEMS).filter((item) =>
    canViewPath(permissions, item.path),
  );

  // The live counts shown at the right edge of Alerts and Emergency.
  function badgeFor(path: string): NavBadge | null {
    if (path === '/alerts' && alerts) return { count: alerts.count, tone: alerts.tone, label: `${alerts.count} open alerts` };
    if (path === '/emergency' && emergencyCount > 0) {
      return { count: emergencyCount, tone: 'danger', label: emergencyCount === 1 ? '1 station in emergency' : `${emergencyCount} stations in emergency` };
    }
    return null;
  }

  const searching = query.trim() !== '';
  const matches = filterNavItems(visibleItems, query);
  const { top, sections } = buildNavSections(visibleItems);

  const toggleGroup = (name: string) => setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));

  return (
    <aside className="mlock-sidebar">
      <div className="mlock-sidebar__top">
        <div className="mlock-sidebar__brand">
          <BrandMark />
          <div>
            <div className="mlock-sidebar__brand-name">MLock</div>
            <div className="mlock-sidebar__brand-sub">Admin console</div>
          </div>
        </div>
        <SidebarSearch value={query} onChange={setQuery} />
      </div>

      <nav className="mlock-sidebar__nav" aria-label="Main">
        {searching ? (
          matches.length > 0 ? (
            <div className="mlock-nav-group__items">
              {matches.map((item) => (
                <SidebarItem key={item.path} item={item} active={isPathActive(pathname, item.path)} badge={badgeFor(item.path)} />
              ))}
            </div>
          ) : (
            <div className="mlock-sidebar__empty">No pages match “{query.trim()}”.</div>
          )
        ) : (
          <>
            <div className="mlock-nav-group__items">
              {top.map((item) => (
                <SidebarItem key={item.path} item={item} active={isPathActive(pathname, item.path)} badge={badgeFor(item.path)} />
              ))}
            </div>
            {sections.map((section) => (
              <SidebarGroup
                key={section.name}
                section={section}
                open={!!openGroups[section.name]}
                pathname={pathname}
                onToggle={toggleGroup}
              />
            ))}
          </>
        )}
      </nav>

      <SidebarStatus alertCount={mayViewAlerts ? (alerts?.count ?? 0) : null} alertTone={alerts?.tone} emergencyCount={mayViewEmergency ? emergencyCount : null} />

    </aside>
  );
}
