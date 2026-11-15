import type { Tone } from '@/components/shared/tone';
import { bookingDetailHref, paymentDetailHref, stationDetailHref, userDetailHref } from '@/utils/entity-links';
import { formatDate, formatDuration, formatRupees } from '@/utils/formatters';
import { isUuid } from '../../wallet/lib/wallet-search';
import type { AuditEntry } from '../types/audit.types';

// The wording of the Audit Log: plain labels for actions, record types and fields, readable values, and the list of
// what an action changed. Everything here is a pure function.

const ACTION_LABELS = new Map<string, string>([
  ['ADMIN_LOGIN_SUCCEEDED', 'Signed in'],
  ['ADMIN_LOGOUT', 'Signed out'],
  ['ADMIN_MFA_ENROLLED', 'Set up two-step sign-in'],
  ['ADMIN_INVITE_ACCEPTED', 'Accepted an admin invite'],
  ['INVITE_ADMIN', 'Invited an admin'],
  ['SUSPEND_ADMIN', 'Suspended an admin'],
  ['REACTIVATE_ADMIN', 'Reactivated an admin'],
  ['CHANGE_ADMIN_USER_ROLE', "Changed an admin's role"],
  ['RESET_ADMIN_MFA', "Reset an admin's two-step sign-in"],
  ['CREATE_ROLE', 'Created a role'],
  ['UPDATE_ROLE', 'Updated a role'],
  ['DELETE_ROLE', 'Deleted a role'],
  ['CREATE_STATION', 'Added a station'],
  ['UPDATE_STATION_PROFILE', 'Edited station details'],
  ['UPDATE_STATION_STATUS', "Changed a station's status"],
  ['DELETE_STATION', 'Deleted a station'],
  ['RECOVER_STATION', 'Recovered a station'],
  ['UPLOAD_STATION_PHOTO', 'Added a station photo'],
  ['DELETE_STATION_PHOTO', 'Removed a station photo'],
  ['EMERGENCY_OFFLINE', 'Took a station offline (emergency)'],
  ['EMERGENCY_RESTORE', 'Restored a station after an emergency'],
  ['CANCEL_BOOKING', 'Cancelled a booking'],
  ['FORCE_COMPLETE_BOOKING', 'Force-completed a booking'],
  ['FORCE_UNLOCK_LOCKER', 'Force-unlocked a locker'],
  ['RESOLVE_DOOR_OPEN_BOOKING', 'Resolved a door-open booking'],
  ['ISSUE_REFUND', 'Issued a refund'],
  ['CHECK_REFUND', 'Checked a refund with Razorpay'],
  ['REFUND_TO_WALLET_INSTEAD', 'Refunded to the wallet instead'],
  ['SYNC_PAYMENT_REFUNDS', 'Synced refunds from Razorpay'],
  ['MANUAL_WALLET_CREDIT', 'Added money to a wallet'],
  ['MANUAL_WALLET_DEBIT', 'Took money from a wallet'],
  ['RESET_STORAGE_PIN', "Reset a customer's storage PIN"],
  ['DEACTIVATE_USER', 'Deactivated a customer'],
  ['REACTIVATE_USER', 'Reactivated a customer'],
  ['CREATE_COUPON', 'Created a coupon'],
  ['DEACTIVATE_COUPON', 'Deactivated a coupon'],
  ['CREATE_PRICING_RULE', 'Added a price'],
  ['UPDATE_PRICING_RULE', 'Changed a price'],
  ['UPDATE_BILLING_SETTINGS', 'Changed the billing timing'],
  ['SEND_BROADCAST', 'Sent a broadcast'],
  ['UPDATE_SUPPORT_TICKET', 'Updated a support ticket'],
  ['CREATE_APP_FAQ', 'Added an FAQ'],
  ['UPDATE_APP_FAQ', 'Edited an FAQ'],
  ['REORDER_APP_FAQS', 'Reordered the FAQs'],
  ['UPDATE_APP_SETTINGS', 'Changed the contact or legal links'],
  ['UPDATE_APP_VERSION_POLICY', 'Changed the app version rules'],
]);

const ENTITY_LABELS = new Map<string, string>([
  ['station', 'Station'],
  ['locker', 'Locker'],
  ['booking', 'Booking'],
  ['booking_due', 'Booking charge'],
  ['user', 'Customer'],
  ['wallet', 'Wallet'],
  ['payment', 'Payment'],
  ['refund', 'Refund'],
  ['coupon', 'Coupon'],
  ['pricing_rule', 'Price'],
  ['billing_settings', 'Billing settings'],
  ['support_ticket', 'Support ticket'],
  ['hardware_alert', 'Hardware alert'],
  ['admin_alert', 'Alert'],
  ['admin_user', 'Admin'],
  ['admin_invite', 'Admin invite'],
  ['role', 'Role'],
  ['notification_broadcast', 'Broadcast'],
  ['app_faq', 'FAQ'],
  ['app_settings', 'App settings'],
  ['app_version_policy', 'App version rules'],
]);

const FIELD_LABELS = new Map<string, string>([
  ['isActive', 'Active'],
  ['is_active', 'Active'],
  ['questionEn', 'Question (English)'],
  ['questionHi', 'Question (Hindi)'],
  ['answerEn', 'Answer (English)'],
  ['answerHi', 'Answer (Hindi)'],
  ['minVersion', 'Minimum version'],
  ['latestVersion', 'Latest version'],
  ['playStoreUrl', 'Play Store link'],
  ['appQrUrl', 'App QR address'],
  ['idleVideoFullScreen', 'Full-screen video'],
  ['idleShowQr', 'Show QR code'],
  ['overtimeGraceMinutes', 'Overtime grace'],
  ['doorCloseFreeMinutes', 'Door-close free window'],
  ['minDurationMinutes', 'Minimum duration'],
  ['maxDurationMinutes', 'Maximum duration'],
  ['razorpayRefundId', 'Razorpay refund ID'],
  ['razorpayStatus', 'Razorpay status'],
  ['roleId', 'Role'],
  ['usedBackupCode', 'Used a backup code'],
  ['mfaEnabled', 'Two-step sign-in'],
  ['support_phone', 'Support phone'],
  ['whatsapp_number', 'WhatsApp number'],
]);

const NOISE_KEYS = new Set(['id', 'createdAt', 'updatedAt', 'inEffect']);
const PRIORITY_KEYS = ['reason', 'name', 'title', 'code', 'email'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

function sentenceCase(text: string): string {
  const spaced = text.toLowerCase().replace(/_/g, ' ').trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function isKnownAction(action: string): boolean {
  return ACTION_LABELS.has(action);
}

export function actionLabel(action: string): string {
  return ACTION_LABELS.get(action) ?? sentenceCase(action);
}

const NEUTRAL_ACTIONS = new Set(['ADMIN_LOGIN_SUCCEEDED', 'ADMIN_LOGOUT', 'ADMIN_MFA_ENROLLED']);

/** The colour meaning of an action: danger for removals, warning for money and forced actions, success for new things. */
export function actionTone(action: string): Tone {
  if (NEUTRAL_ACTIONS.has(action)) return 'neutral';
  if (/^(DELETE|SUSPEND|DEACTIVATE|CANCEL)/.test(action) || action === 'EMERGENCY_OFFLINE') return 'danger';
  if (/^(FORCE|RESET|MANUAL_WALLET|RESOLVE)/.test(action) || action === 'ISSUE_REFUND' || action === 'REFUND_TO_WALLET_INSTEAD' || action === 'SYNC_PAYMENT_REFUNDS') return 'warning';
  if (/^(CREATE|REACTIVATE|RECOVER|UPLOAD|INVITE|ADMIN_INVITE)/.test(action) || action === 'EMERGENCY_RESTORE') return 'success';
  return 'info';
}

export function entityLabel(entityType: string): string {
  return ENTITY_LABELS.get(entityType) ?? sentenceCase(entityType);
}

/** Every record type that can appear in the log, sorted by its label, for the filter dropdown. */
export const AUDIT_ENTITY_OPTIONS: readonly { readonly value: string; readonly label: string }[] = [...ENTITY_LABELS.entries()]
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => a.label.localeCompare(b.label));

export function fieldLabel(key: string): string {
  const known = FIELD_LABELS.get(key);
  if (known !== undefined) return known;
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase()
    .split(' ')
    .filter((word) => word !== '');
  if (words[words.length - 1] === 'paise') words.pop();
  const text = words.map((word) => (word === 'id' ? 'ID' : word)).join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A value in words a person reads: paise as rupees, minutes as a duration, true as Yes, nothing as Empty. */
export function formatAuditValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return 'Empty';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (/paise$/i.test(key)) return formatRupees(value);
    if (/minutes$/i.test(key)) return formatDuration(value);
    return String(value);
  }
  if (typeof value === 'string') {
    const text = value.trim();
    if (text === '') return 'Empty';
    return ISO_DATE.test(text) ? formatDate(text) : text;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'Empty';
    const simple = value.every((item) => typeof item === 'string' || typeof item === 'number');
    return simple && value.length <= 5 ? value.map(String).join(', ') : value.length + ' items';
  }
  if (typeof value === 'object') {
    const json = JSON.stringify(value);
    return json.length <= 60 ? json : Object.keys(value).length + ' fields';
  }
  return String(value);
}

export interface AuditChange {
  readonly field: string;
  readonly label: string;
  readonly kind: 'changed' | 'added' | 'removed';
  readonly before: string | null;
  readonly after: string | null;
}

function rank(key: string): number {
  const index = PRIORITY_KEYS.indexOf(key);
  return index === -1 ? PRIORITY_KEYS.length : index;
}

function sameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** What an action changed. With a before and an after: only the fields that differ. With one side only: every value on it. */
export function buildChanges(before: Record<string, unknown> | null, after: Record<string, unknown> | null): AuditChange[] {
  const old = before ?? {};
  const now = after ?? {};
  const keys = [...new Set([...Object.keys(now), ...Object.keys(old)])].filter((key) => !NOISE_KEYS.has(key)).sort((a, b) => rank(a) - rank(b));
  const changes: AuditChange[] = [];
  for (const key of keys) {
    const inBefore = key in old;
    const inAfter = key in now;
    const label = fieldLabel(key);
    if (inBefore && inAfter) {
      if (!sameValue(old[key], now[key])) changes.push({ field: key, label, kind: 'changed', before: formatAuditValue(key, old[key]), after: formatAuditValue(key, now[key]) });
    } else if (inAfter) {
      changes.push({ field: key, label, kind: 'added', before: null, after: formatAuditValue(key, now[key]) });
    } else {
      changes.push({ field: key, label, kind: 'removed', before: formatAuditValue(key, old[key]), after: null });
    }
  }
  return changes;
}

/** One line for the table: the first change, or the first two values for a creation, plus how many more there are. */
export function summarizeEntry(entry: Pick<AuditEntry, 'before_data' | 'after_data'>): string {
  const changes = buildChanges(entry.before_data, entry.after_data);
  const first = changes[0];
  if (first === undefined) return '';
  if (first.kind === 'changed') {
    const rest = changes.length - 1;
    return first.label + ': ' + first.before + ' → ' + first.after + (rest > 0 ? ' and ' + rest + ' more' : '');
  }
  const shown = changes.slice(0, 2).map((change) => change.label + ': ' + (change.after ?? change.before ?? ''));
  const rest = changes.length - 2;
  return shown.join(', ') + (rest > 0 ? ' and ' + rest + ' more' : '');
}

/** The page of the record an entry is about, or null when that record type has no detail page or the id is not usable. */
export function entityHref(entityType: string | null, entityId: string | null): string | null {
  if (entityType === null || entityId === null || !isUuid(entityId)) return null;
  switch (entityType) {
    case 'station':
      return stationDetailHref(entityId);
    case 'booking':
      return bookingDetailHref(entityId);
    case 'user':
      return userDetailHref(entityId);
    case 'payment':
      return paymentDetailHref(entityId);
    default:
      return null;
  }
}

/** The action codes whose plain label contains the search text, so typing "price" also finds "Changed a price". */
export function actionsMatching(term: string): string[] {
  const needle = term.trim().toLowerCase();
  if (needle === '') return [];
  return [...ACTION_LABELS.entries()].filter(([, label]) => label.toLowerCase().includes(needle)).map(([action]) => action);
}

/** One sentence for the top of the side panel: who did what. */
export function describeEntry(entry: Pick<AuditEntry, 'action' | 'admin_name' | 'admin_id'>): string {
  const label = actionLabel(entry.action);
  return (entry.admin_name ?? 'An admin') + ' ' + label.charAt(0).toLowerCase() + label.slice(1) + '.';
}
