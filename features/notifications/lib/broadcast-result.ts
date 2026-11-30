import {
  reachLabel,
  type BroadcastAudience,
  type BroadcastChannel,
} from './broadcast-form';

export interface BroadcastResult {
  channel: BroadcastChannel;
  audience: BroadcastAudience;
  recipients: number;
  attempted: number;
  failed: number;
}

export type ResultTone = 'success' | 'warning' | 'danger' | 'neutral';

export interface ResultStat {
  label: string;
  value: string;
}

export interface ResultSummary {
  tone: ResultTone;
  headline: string;
  detail: string;
  stats: ResultStat[];
}

const CHANNELS: readonly string[] = ['push', 'email'];
const AUDIENCES: readonly string[] = ['all', 'active_bookings', 'specific', 'station_bookings'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isChannel(value: unknown): value is BroadcastChannel {
  return typeof value === 'string' && CHANNELS.includes(value);
}

function isAudience(value: unknown): value is BroadcastAudience {
  return typeof value === 'string' && AUDIENCES.includes(value);
}

export function parsePreviewResponse(body: unknown): number | null {
  if (!isRecord(body) || !isRecord(body.data)) return null;
  const { recipients } = body.data;
  return isCount(recipients) ? recipients : null;
}

export function parseSendResponse(body: unknown): BroadcastResult | null {
  if (!isRecord(body) || !isRecord(body.data)) return null;
  const { channel, audience, recipients, attempted, failed } = body.data;
  if (!isChannel(channel) || !isAudience(audience)) return null;
  if (!isCount(recipients) || !isCount(attempted) || !isCount(failed)) return null;
  return { channel, audience, recipients, attempted, failed };
}

const formatter = new Intl.NumberFormat('en-IN');

function format(count: number): string {
  return formatter.format(count);
}

export function describeBroadcastResult(result: BroadcastResult): ResultSummary {
  const { channel, recipients, attempted, failed } = result;
  const stats: ResultStat[] = [
    { label: 'Found', value: format(recipients) },
    { label: 'Sent', value: format(attempted) },
    { label: 'Failed', value: format(failed) },
  ];

  if (recipients === 0) {
    return {
      tone: 'neutral',
      headline: 'Nobody to send to',
      detail:
        channel === 'push'
          ? 'No devices were found for this audience.'
          : 'No email addresses were found for this audience.',
      stats,
    };
  }

  if (attempted === 0) {
    return {
      tone: 'danger',
      headline: 'Nothing was sent',
      detail: `All ${reachLabel(channel, recipients)} failed. Nobody received it, so it is safe to try again.`,
      stats,
    };
  }

  if (failed > 0) {
    return {
      tone: 'warning',
      headline: 'Partly sent',
      detail: `${format(attempted)} sent and ${format(failed)} failed. Sending again would reach everyone a second time, including the people who already received it.`,
      stats,
    };
  }

  return {
    tone: 'success',
    headline: `Sent to ${reachLabel(channel, attempted)}`,
    detail:
      channel === 'push'
        ? 'Handed to the push service. This is not proof that every phone received it.'
        : 'Handed to the email service. This is not proof that every inbox received it.',
    stats,
  };
}
