// The chips of the Audit Log filter bar: which record types each group covers, and the date ranges.

export interface AuditGroup {
  readonly value: string;
  readonly label: string;
  readonly types: readonly string[];
}

/** Every record type that can appear in the log belongs to exactly one group (a test checks it). */
export const AUDIT_GROUPS: readonly AuditGroup[] = [
  { value: 'money', label: 'Money', types: ['refund', 'payment', 'wallet', 'coupon', 'pricing_rule', 'billing_settings', 'booking_due'] },
  { value: 'bookings', label: 'Bookings', types: ['booking', 'locker'] },
  { value: 'customers', label: 'Customers', types: ['user'] },
  { value: 'stations', label: 'Stations', types: ['station'] },
  { value: 'access', label: 'Admins and access', types: ['admin_user', 'admin_invite', 'role'] },
  { value: 'app', label: 'App content', types: ['app_faq', 'app_settings', 'app_version_policy', 'notification_broadcast'] },
  { value: 'support', label: 'Support and alerts', types: ['support_ticket', 'hardware_alert', 'admin_alert'] },
];

export const AUDIT_GROUP_OPTIONS: { value: string; label: string }[] = [{ value: '', label: 'All records' }, ...AUDIT_GROUPS.map(({ value, label }) => ({ value, label }))];

export const AUDIT_RANGE_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
];

/** The record types behind a group chip. All records (or an unknown value) gives an empty list, meaning no filter. */
export function typesForGroup(group: string): readonly string[] {
  return AUDIT_GROUPS.find((candidate) => candidate.value === group)?.types ?? [];
}

/** When a date range starts, or null for Any time. "Today" starts at midnight in the browser's time zone. */
export function rangeStart(range: string, now: Date): Date | null {
  if (range === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === '7d') return new Date(now.getTime() - 7 * 86_400_000);
  if (range === '30d') return new Date(now.getTime() - 30 * 86_400_000);
  return null;
}
