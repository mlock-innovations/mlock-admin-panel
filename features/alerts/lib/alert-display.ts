import type { Tone } from '../../../components/shared/tone';

// Words and colours for the Alerts page. Anything unknown is shown as it arrived, so a new backend value is never hidden.

const SEVERITY_LABELS = new Map<string, string>([
  ['critical', 'Critical'],
  ['high', 'High'],
  ['medium', 'Medium'],
  ['low', 'Low'],
]);

const SEVERITY_TONES = new Map<string, Tone>([
  ['critical', 'danger'],
  ['high', 'warning'],
  ['medium', 'info'],
  ['low', 'neutral'],
]);

const STATUS_LABELS = new Map<string, string>([
  ['open', 'Open'],
  ['acknowledged', 'Acknowledged'],
  ['investigating', 'Investigating'],
  ['resolved', 'Resolved'],
]);

const STATUS_TONES = new Map<string, Tone>([
  ['open', 'warning'],
  ['acknowledged', 'info'],
  ['investigating', 'info'],
  ['resolved', 'success'],
]);

// These statuses still need someone's attention. The backend counts them the same way in its summary.
const ACTIVE_STATUSES = new Set<string>(['open', 'acknowledged', 'investigating']);

const TYPE_LABELS = new Map<string, string>([
  ['REFUND_FAILED_AT_RAZORPAY', 'Refund failed at Razorpay'],
  ['REFUND_STATUS_CONFLICT', 'Refund status conflict'],
  ['REFUND_MADE_IN_RAZORPAY', 'Refund made in the Razorpay dashboard'],
  ['REFUND_EXCEEDS_PAYMENT', 'Possible double refund'],
  ['REFUND_FOR_UNKNOWN_PAYMENT', 'Refund on an unknown payment'],
  ['UNRECORDED_RAZORPAY_REFUND', 'Razorpay refund not recorded'],
]);

const NEXT_STEPS = new Map<string, string>([
  [
    'REFUND_FAILED_AT_RAZORPAY',
    'Razorpay could not send this refund, so the money did not move. Open the refund in your Razorpay dashboard to see why, then refund the customer to their wallet instead if needed.',
  ],
  [
    'REFUND_STATUS_CONFLICT',
    'Our record and Razorpay disagree about this refund. Nothing was changed automatically. Open the refund in Razorpay to see its true status before taking any action.',
  ],
  [
    'REFUND_MADE_IN_RAZORPAY',
    'This refund was made by hand in the Razorpay dashboard, not from this panel, and was recorded here from the Razorpay notification. Check that it was meant to happen. The customer was not sent a message from MLock, so tell them yourself if needed. Resolve this alert once you have checked.',
  ],
  [
    'REFUND_EXCEEDS_PAYMENT',
    'Refunds on this payment add up to more than was paid, so the customer may have been refunded twice. Open the payment in the Razorpay dashboard and compare its refunds with the refunds listed here. Do not refund anything more on this payment until you know what happened.',
  ],
  [
    'REFUND_FOR_UNKNOWN_PAYMENT',
    'Razorpay reported a refund on a payment that is not in our records, so nothing was recorded. Open the refund in the Razorpay dashboard to see which payment it belongs to and whether it should be on this account.',
  ],
  [
    'UNRECORDED_RAZORPAY_REFUND',
    'Razorpay sent a refund notification that could not be recorded here, for example because its amount or payment was missing. Nothing was recorded. Open the refund in the Razorpay dashboard and check what happened to it.',
  ],
]);

export function severityLabel(severity: string): string {
  return SEVERITY_LABELS.get(severity) ?? severity;
}

export function severityTone(severity: string): Tone {
  return SEVERITY_TONES.get(severity) ?? 'neutral';
}

export function alertStatusLabel(status: string): string {
  return STATUS_LABELS.get(status) ?? status;
}

export function alertStatusTone(status: string): Tone {
  return STATUS_TONES.get(status) ?? 'neutral';
}

export function isActiveAlertStatus(status: string): boolean {
  return ACTIVE_STATUSES.has(status);
}

export function alertTypeLabel(alertType: string): string {
  const known = TYPE_LABELS.get(alertType.toUpperCase());
  if (known) return known;
  const words = alertType.trim().toLowerCase().replace(/[_\s-]+/g, ' ');
  if (words === '') return 'Alert';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// What the admin should do about this kind of alert, or null when we have no specific advice.
export function alertNextStep(alertType: string): string | null {
  return NEXT_STEPS.get(alertType.toUpperCase()) ?? null;
}
