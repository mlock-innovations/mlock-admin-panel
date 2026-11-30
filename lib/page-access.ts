// Which permission each admin page needs. This must match what the BACKEND demands for the data the
// page loads (the backend is the real lock; this file only decides what the menu shows and when a page
// shows "no access" instead of loading and failing with a 403).
// A page folder with no rule here is blocked for everyone, so a forgotten rule can never expose a page.

export type PermissionMap = Record<string, unknown>;

export interface PageRule {
  path: string;
  label: string;
  resource: string;
  action: string;
  /** false = never picked as the page someone lands on after signing in. */
  landing?: boolean;
  /** Other permissions the page needs as well, because it loads data from routes guarded by them. */
  also?: readonly { resource: string; action: string }[];
}

export const PAGE_RULES: readonly PageRule[] = [
  { path: '/dashboard', label: 'Dashboard', resource: 'analytics', action: 'read' },
  { path: '/emergency', label: 'Emergency', resource: 'stations', action: 'write', landing: false },
  { path: '/alerts', label: 'Alerts', resource: 'payments', action: 'read', landing: false },
  { path: '/stations', label: 'Stations', resource: 'stations', action: 'read' },
  // The locker list is loaded station by station (useLockers), so this page also needs the stations list.
  { path: '/lockers', label: 'Lockers', resource: 'lockers', action: 'read', also: [{ resource: 'stations', action: 'read' }] },
  { path: '/bookings', label: 'Bookings', resource: 'bookings', action: 'read' },
  { path: '/users', label: 'Users', resource: 'users', action: 'read' },
  { path: '/payments', label: 'Payments', resource: 'payments', action: 'read' },
  // The customer list and totals on this page come from the users routes, which the backend guards with users:read.
  { path: '/wallet', label: 'Wallet', resource: 'wallet', action: 'read', also: [{ resource: 'users', action: 'read' }] },
  { path: '/refunds', label: 'Refunds', resource: 'payments', action: 'read' },
  { path: '/revenue', label: 'Revenue', resource: 'revenue_reports', action: 'read' },
  { path: '/analytics', label: 'Analytics', resource: 'analytics', action: 'read' },
  { path: '/coupons', label: 'Coupons', resource: 'coupons', action: 'read' },
  { path: '/notifications', label: 'Notifications', resource: 'notifications', action: 'broadcast' },
  { path: '/cameras', label: 'Cameras', resource: 'stations', action: 'read' },
  { path: '/hardware', label: 'Hardware', resource: 'hardware', action: 'read' },
  { path: '/support', label: 'Support', resource: 'support_tickets', action: 'read' },
  { path: '/shift', label: 'Shift Report', resource: 'analytics', action: 'read' },
  { path: '/churn', label: 'Churn Signals', resource: 'analytics', action: 'read' },
  { path: '/pricing', label: 'Pricing', resource: 'pricing', action: 'read' },
  { path: '/app-content', label: 'App Content', resource: 'app_content', action: 'read' },
  { path: '/kiosk', label: 'Kiosk', resource: 'app_content', action: 'read' },
  { path: '/roles', label: 'Roles', resource: 'roles', action: 'read' },
  { path: '/audit', label: 'Audit Log', resource: 'audit_log', action: 'read' },
  { path: '/simulator', label: 'Locker Simulator', resource: 'hardware', action: 'read', landing: false },
];

export function permissionsAllow(permissions: PermissionMap, resource: string, action: string): boolean {
  if (permissions['all'] === true) return true;
  const granted = permissions[resource];
  if (!Array.isArray(granted)) return false;
  // Exact match only. The backend does not honour '*', so neither does the menu.
  return granted.includes(action);
}

/** The same check as permissionsAllow, with "read" as the default action. lib/admin-context.tsx re-exports it for the screens. */
export function canAccess(permissions: PermissionMap, resource: string, action = 'read'): boolean {
  return permissionsAllow(permissions, resource, action);
}

/** True when the permissions satisfy the rule's own permission and every extra one it lists. */
export function ruleAllows(permissions: PermissionMap, rule: PageRule): boolean {
  if (!permissionsAllow(permissions, rule.resource, rule.action)) return false;
  return (rule.also ?? []).every((extra) => permissionsAllow(permissions, extra.resource, extra.action));
}

/** Finds the rule for a path. "/bookings/123" uses the "/bookings" rule; "/bookings-evil" matches nothing. */
export function pageRuleFor(pathname: string): PageRule | undefined {
  return PAGE_RULES.find((rule) => pathname === rule.path || pathname.startsWith(rule.path + '/'));
}

/**
 * Pages every signed-in admin may open, whatever their role. They only ever touch the person's own account
 * (the backend routes behind them need a signed-in admin and nothing more). A page that is neither listed here
 * nor in PAGE_RULES is still blocked for everyone.
 */
export const OPEN_PATHS: readonly string[] = ['/account'];

function isOpenPath(pathname: string): boolean {
  return OPEN_PATHS.some((path) => pathname === path || pathname.startsWith(path + '/'));
}

export function canViewPath(permissions: PermissionMap, pathname: string): boolean {
  if (isOpenPath(pathname)) return true;
  const rule = pageRuleFor(pathname);
  if (!rule) return false;
  return ruleAllows(permissions, rule);
}

/** The first page (in menu order) this role may open, or null when the role allows no page. */
export function firstAllowedPage(permissions: PermissionMap): PageRule | null {
  const found = PAGE_RULES.find(
    (rule) => rule.landing !== false && ruleAllows(permissions, rule),
  );
  return found ?? null;
}
