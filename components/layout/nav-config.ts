import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BellRing,
  CalendarDays,
  Camera,
  ClipboardList,
  Cpu,
  CreditCard,
  FlaskConical,
  HeadphonesIcon,
  IndianRupee,
  LayoutDashboard,
  Lock,
  MapPin,
  Monitor,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Tag,
  TrendingDown,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  isDanger?: boolean;
}

export interface NavGroup {
  name: string;
  paths: string[];
}

export interface NavSection {
  name: string;
  items: NavItem[];
}

export interface Crumb {
  label: string;
  href?: string;
}

export const ALL_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Emergency', path: '/emergency', icon: AlertTriangle, isDanger: true },
  { label: 'Alerts', path: '/alerts', icon: BellRing },
  { label: 'Stations', path: '/stations', icon: MapPin },
  { label: 'Lockers', path: '/lockers', icon: Lock },
  { label: 'Bookings', path: '/bookings', icon: CalendarDays },
  { label: 'Users', path: '/users', icon: Users },
  { label: 'Payments', path: '/payments', icon: CreditCard },
  { label: 'Wallet', path: '/wallet', icon: Wallet },
  { label: 'Refunds', path: '/refunds', icon: RotateCcw },
  { label: 'Revenue', path: '/revenue', icon: BarChart3 },
  { label: 'Analytics', path: '/analytics', icon: Activity },
  { label: 'Coupons', path: '/coupons', icon: Tag },
  { label: 'Notifications', path: '/notifications', icon: Bell },
  { label: 'Cameras', path: '/cameras', icon: Camera },
  { label: 'Hardware', path: '/hardware', icon: Cpu },
  { label: 'Kiosk', path: '/kiosk', icon: Monitor },
  { label: 'Support', path: '/support', icon: HeadphonesIcon },
  { label: 'Shift Report', path: '/shift', icon: ClipboardList },
  { label: 'Churn Signals', path: '/churn', icon: TrendingDown },
  { label: 'Pricing', path: '/pricing', icon: IndianRupee },
  { label: 'App Content', path: '/app-content', icon: Smartphone },
  { label: 'Roles', path: '/roles', icon: ShieldCheck },
  { label: 'Audit Log', path: '/audit', icon: ScrollText },
];

// Pages kept in the code but hidden from the menu until the feature is in use. Remove a path here to bring it back.
export const HIDDEN_FOR_NOW: string[] = ['/cameras', '/churn', '/hardware', '/shift'];

export const NAV_ITEMS: NavItem[] = ALL_NAV_ITEMS.filter((item) => !HIDDEN_FOR_NOW.includes(item.path));

// DEVELOPMENT ONLY: shown only when the backend reports the Locker Simulator is on (it answers 404 in production).
export const SIMULATOR_ITEM: NavItem = { label: 'Locker Simulator', path: '/simulator', icon: FlaskConical };

// Sidebar groups. Items not listed here (for example a future tab) still show at the top level.
export const NAV_GROUPS: NavGroup[] = [
  { name: 'Operations', paths: ['/stations', '/lockers', '/bookings', '/cameras', '/hardware', '/kiosk'] },
  { name: 'Customers', paths: ['/users', '/support', '/notifications'] },
  { name: 'Money', paths: ['/payments', '/wallet', '/refunds', '/revenue', '/coupons', '/pricing'] },
  { name: 'Insights', paths: ['/analytics', '/churn', '/shift'] },
  { name: 'Admin', paths: ['/app-content', '/roles', '/audit'] },
  { name: 'Developer tools', paths: ['/simulator'] },
];

// Pages that are reachable but not listed in the sidebar.
const EXTRA_PAGE_LABELS: Record<string, string> = {
  '/account': 'My account',
};

/** True when `pathname` is `path` itself or a page inside it (for example /bookings/abc). */
export function isPathActive(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(path + '/');
}

/** The name of the sidebar group a page belongs to, or null for top-level pages. */
export function groupOfPath(pathname: string): string | null {
  const group = NAV_GROUPS.find((g) => g.paths.some((p) => isPathActive(pathname, p)));
  return group ? group.name : null;
}

/** Splits visible items into top-level items and grouped sections. Groups with no visible items are left out. */
export function buildNavSections(items: NavItem[]): { top: NavItem[]; sections: NavSection[] } {
  const grouped = new Set(NAV_GROUPS.flatMap((g) => g.paths));
  const top = items.filter((item) => !grouped.has(item.path));
  const sections = NAV_GROUPS.map((group) => ({
    name: group.name,
    items: items.filter((item) => group.paths.includes(item.path)),
  })).filter((section) => section.items.length > 0);
  return { top, sections };
}

/** Case-insensitive label filter used by the sidebar search box. An empty query returns everything. */
export function filterNavItems(items: NavItem[], query: string): NavItem[] {
  const q = query.trim().toLowerCase();
  if (q === '') return items;
  return items.filter((item) => item.label.toLowerCase().includes(q));
}

/** Breadcrumb trail for the top bar: group (if any), then the page. Unknown pages give an empty trail. */
export function breadcrumbsFor(pathname: string): Crumb[] {
  const item = [...ALL_NAV_ITEMS, SIMULATOR_ITEM].find((i) => isPathActive(pathname, i.path));
  if (!item) {
    const extra = Object.keys(EXTRA_PAGE_LABELS).find((p) => isPathActive(pathname, p));
    return extra ? [{ label: EXTRA_PAGE_LABELS[extra] }] : [];
  }
  const group = groupOfPath(item.path);
  const crumbs: Crumb[] = [];
  if (group) crumbs.push({ label: group });
  crumbs.push({ label: item.label, href: item.path });
  return crumbs;
}
