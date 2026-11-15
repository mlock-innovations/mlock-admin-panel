import type { Tone } from '../../../components/shared/tone';
import { formatDate, formatRupees } from '../../../utils/formatters';
import type { BookingDueRow, BookingDueStatus, UserDuesData } from '../types/wallet.types';
import { REASON_MAX, REASON_MIN } from './wallet-deduction';

const REASON_LABEL = new Map<string, string>([
  ['overtime_shortfall', 'Overtime'],
  ['door_open_extra', 'Door left open'],
]);

export function dueReasonLabel(reason: string): string {
  const known = REASON_LABEL.get(reason);
  if (known !== undefined) return known;
  const spaced = reason.replace(/_/g, ' ').trim();
  if (spaced === '') return 'Charge';
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export const DUE_STATUS_LABEL: Readonly<Record<BookingDueStatus, string>> = {
  pending: 'Pending',
  cleared: 'Cleared',
  waived: 'Waived',
};

export const DUE_STATUS_TONE: Readonly<Record<BookingDueStatus, Tone>> = {
  pending: 'warning',
  cleared: 'success',
  waived: 'neutral',
};

// What is still owed on a charge. Never negative.
export function dueRemainingPaise(due: Pick<BookingDueRow, 'total_due_paise' | 'amount_paid_paise'>): number {
  return Math.max(0, due.total_due_paise - due.amount_paid_paise);
}

export function waiveButtonLabel(due: Pick<BookingDueRow, 'total_due_paise' | 'amount_paid_paise'>): string {
  return `Waive ${formatRupees(dueRemainingPaise(due))}`;
}

export interface DueDescription {
  title: string;
  status: BookingDueStatus;
  amountLine: string;
  lines: string[];
}

// The text of one charge: a title, an amount line, then what happened to it, oldest first.
export function describeDue(due: BookingDueRow): DueDescription {
  const base = `Total ${formatRupees(due.total_due_paise)} · Paid ${formatRupees(due.amount_paid_paise)}`;
  const amountLine = due.status === 'pending' ? `${base} · Remaining ${formatRupees(dueRemainingPaise(due))}` : base;

  const lines: string[] = [`Raised ${formatDate(due.created_at)}`];
  if (due.cleared_at !== null) lines.push(`Cleared ${formatDate(due.cleared_at)}`);
  for (const payment of due.payments) {
    lines.push(`Paid ${formatRupees(payment.amount_paise)} by ${payment.payment_method} on ${formatDate(payment.created_at)}`);
  }
  if (due.status === 'waived' && due.waive !== null) {
    lines.push(`Waived by ${due.waive.admin_name}: “${due.waive.reason}”`);
  }

  return { title: `${dueReasonLabel(due.reason)} · ${due.invoice_number}`, status: due.status, amountLine, lines };
}

export type WaiveReasonCheck = { ok: true; reason: string } | { ok: false; error: string | null };

// Same limits the backend enforces. An empty field stays quiet; only a real mistake shows a message.
export function checkWaiveReason(text: string): WaiveReasonCheck {
  const reason = text.trim();
  if (reason.length === 0) return { ok: false, error: null };
  if (reason.length < REASON_MIN) return { ok: false, error: `Add a reason of at least ${REASON_MIN} characters.` };
  if (reason.length > REASON_MAX) return { ok: false, error: `Keep the reason to ${REASON_MAX} characters or fewer.` };
  return { ok: true, reason };
}

export interface DuesSummary {
  text: string;
  tone: Tone;
}

export function duesSummary(data: UserDuesData): DuesSummary {
  return data.pending_total_paise > 0
    ? { text: `${formatRupees(data.pending_total_paise)} pending`, tone: 'warning' }
    : { text: 'Nothing pending', tone: 'success' };
}
