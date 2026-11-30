// ─── Notification display helpers ─────────────────────────────────────────────
// Pure logic behind the Notifications screens: labels, colours (as tone names, never
// hex), recipient text, message previews and the read state. No React, no network.

import type { Tone } from '../../../components/shared/tone';

const CHANNEL_LABELS = new Map<string, string>([
  ['push', 'Push'],
  ['email', 'Email'],
  ['sms', 'SMS'],
]);

const CHANNEL_TONES = new Map<string, Tone>([
  ['push', 'info'],
  ['email', 'warning'],
  ['sms', 'neutral'],
]);

const STATUS_LABELS = new Map<string, string>([
  ['sent', 'Sent'],
  ['delivered', 'Delivered'],
  ['failed', 'Failed'],
]);

const STATUS_TONES = new Map<string, Tone>([
  ['sent', 'info'],
  ['delivered', 'success'],
  ['failed', 'danger'],
]);

/** "whatsapp" -> "Whatsapp"; empty text -> "Unknown". */
function capitalise(value: string): string {
  return value === '' ? 'Unknown' : value.charAt(0).toUpperCase() + value.slice(1);
}

export function notificationChannelLabel(channel: string): string {
  return CHANNEL_LABELS.get(channel) ?? capitalise(channel);
}

export function notificationChannelTone(channel: string): Tone {
  return CHANNEL_TONES.get(channel) ?? 'neutral';
}

export function notificationStatusLabel(status: string): string {
  return STATUS_LABELS.get(status) ?? capitalise(status);
}

export function notificationStatusTone(status: string): Tone {
  return STATUS_TONES.get(status) ?? 'neutral';
}

export interface RecipientLines {
  primary: string;
  secondary: string | null;
}

/** Name with the phone underneath; the phone alone without a name; "Unknown user" with neither. */
export function describeRecipient(name: string | null, phone: string | null): RecipientLines {
  const cleanName = name?.trim() ?? '';
  const cleanPhone = phone?.trim() ?? '';
  if (cleanName !== '') return { primary: cleanName, secondary: cleanPhone !== '' ? cleanPhone : null };
  if (cleanPhone !== '') return { primary: cleanPhone, secondary: null };
  return { primary: 'Unknown user', secondary: null };
}

/** One line of the message for a table cell: whitespace collapsed, cut with an ellipsis. */
export function previewText(text: string, maxLength = 80): string {
  const collapsed = text.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= maxLength) return collapsed;
  return `${collapsed.slice(0, maxLength - 1)}…`;
}

/** A notification counts as read once the user opens it in the app's inbox, whatever channel it was sent on. */
export function readLabel(readAt: string | null): string {
  return readAt ? 'Read' : 'Unread';
}

export interface NotificationReference {
  kind: 'booking';
  id: string;
}

/** A link target only where it is certain; any other reference type gets no link. */
export function notificationReference(type: string | null, id: string | null): NotificationReference | null {
  if (type === 'booking' && id) return { kind: 'booking', id };
  return null;
}
