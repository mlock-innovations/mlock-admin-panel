'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAdmin, canAccess } from '@/lib/admin-context';
import {
  LayoutDashboard,
  AlertTriangle,
  MapPin,
  Lock,
  CalendarDays,
  Users,
  CreditCard,
  Wallet,
  BarChart3,
  Tag,
  Bell,
  Camera,
  Cpu,
  HeadphonesIcon,
  ShieldCheck,
  ScrollText,
  LogOut,
  Loader2,
  RotateCcw,
  TrendingDown,
  ClipboardList,
} from 'lucide-react';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  resource: string;
  action?: string;
  superadminOnly?: boolean;
  isDanger?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',      path: '/dashboard',      icon: <LayoutDashboard size={18} />, resource: 'any' },
  { label: 'Emergency',      path: '/emergency',      icon: <AlertTriangle size={18} />,   resource: 'stations', action: 'write', isDanger: true },
  { label: 'Stations',       path: '/stations',       icon: <MapPin size={18} />,          resource: 'stations' },
  { label: 'Lockers',        path: '/lockers',        icon: <Lock size={18} />,            resource: 'lockers' },
  { label: 'Bookings',       path: '/bookings',       icon: <CalendarDays size={18} />,    resource: 'bookings' },
  { label: 'Users',          path: '/users',          icon: <Users size={18} />,           resource: 'users' },
  { label: 'Payments',       path: '/payments',       icon: <CreditCard size={18} />,      resource: 'payments' },
  { label: 'Wallet',         path: '/wallet',         icon: <Wallet size={18} />,          resource: 'wallet' },
  { label: 'Refunds',        path: '/refunds',        icon: <RotateCcw size={18} />,       resource: 'payments' },
  { label: 'Revenue',        path: '/revenue',        icon: <BarChart3 size={18} />,       resource: 'revenue_reports' },
  { label: 'Coupons',        path: '/coupons',        icon: <Tag size={18} />,             resource: 'coupons' },
  { label: 'Notifications',  path: '/notifications',  icon: <Bell size={18} />,            resource: 'notifications', action: 'broadcast' },
  { label: 'Cameras',        path: '/cameras',        icon: <Camera size={18} />,          resource: 'stations' },
  { label: 'Hardware',       path: '/hardware',       icon: <Cpu size={18} />,             resource: 'hardware' },
  { label: 'Support',        path: '/support',        icon: <HeadphonesIcon size={18} />,  resource: 'support_tickets' },
  { label: 'Shift Report',    path: '/shift',          icon: <ClipboardList size={18} />,   resource: 'any' },
  { label: 'Churn Signals',  path: '/churn',          icon: <TrendingDown size={18} />,    resource: 'users' },
  { label: 'Roles',          path: '/roles',          icon: <ShieldCheck size={18} />,     resource: 'roles', superadminOnly: true },
  { label: 'Audit Log',      path: '/audit',          icon: <ScrollText size={18} />,      resource: 'audit', superadminOnly: true },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const { admin, loading, logout } = useAdmin();

  if (loading) {
    return (
      <aside style={{
        width: '240px', minHeight: '100vh', background: '#111111',
        borderRight: '1px solid #222', display: 'flex',
        alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Loader2 size={20} style={{ color: '#666', animation: 'spin 1s linear infinite' }} />
      </aside>
    );
  }

  const permissions = admin?.permissions ?? {};
  const isSuperadmin = (permissions as Record<string, unknown>)['all'] === true;

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.resource === 'any') return true;
    if (item.superadminOnly) return isSuperadmin;
    return canAccess(permissions, item.resource, item.action ?? 'read');
  });

  return (
    <aside style={{
      width: '240px', minHeight: '100vh', background: '#111111',
      borderRight: '1px solid #1e1e1e', display: 'flex',
      flexDirection: 'column', flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #1e1e1e' }}>
        <div style={{ fontSize: '18px', fontWeight: '700', color: '#ffffff', letterSpacing: '-0.3px' }}>
          MLock
        </div>
        <div style={{ fontSize: '11px', color: '#555', marginTop: '2px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Admin Panel
        </div>
      </div>

      {/* Nav items */}
      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        {visibleItems.map((item) => {
          const active = pathname === item.path || pathname.startsWith(item.path + '/');
          const dangerColor = '#ff453a';
          const iconColor = item.isDanger
            ? (active ? dangerColor : '#7a3030')
            : (active ? '#0071e3' : '#555');
          const textColor = item.isDanger
            ? (active ? dangerColor : '#7a4040')
            : (active ? '#ffffff' : '#888');
          const bgColor = item.isDanger
            ? (active ? '#1a0808' : 'transparent')
            : (active ? '#1e1e1e' : 'transparent');

          return (
            <Link
              key={item.path}
              href={item.path}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '8px 12px', borderRadius: '6px', marginBottom: '2px',
                textDecoration: 'none', fontSize: '14px', fontWeight: '500',
                color: textColor,
                background: bgColor,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ color: iconColor }}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Admin info + logout */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid #1e1e1e' }}>
        {admin && (
          <div style={{ padding: '8px 12px', marginBottom: '4px' }}>
            <div style={{ fontSize: '13px', fontWeight: '500', color: '#ccc' }}>{admin.name}</div>
            <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{admin.role}</div>
          </div>
        )}
        <button
          onClick={logout}
          style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '8px 12px', borderRadius: '6px', width: '100%',
            background: 'transparent', border: 'none', cursor: 'pointer',
            fontSize: '14px', color: '#666',
          }}
        >
          <LogOut size={18} style={{ color: '#555' }} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
