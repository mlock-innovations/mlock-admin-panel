export interface AlertSummary {
  totalOpen: number;
  criticalOpen: number;
  highOpen: number;
  mediumOpen: number;
  lowOpen: number;
  paymentAlerts: number;
  refundAlerts: number;
  hardwareAlerts: number;
  bookingAlerts: number;
  slaBreached: number;
  last24h: number;
  resolved24h: number;
}

export interface AlertBadge {
  count: number;
  tone: 'danger' | 'warning';
}

// The backend sends counts as text ("3") because Postgres returns COUNT that way. Anything that is not a whole number of 0 or more becomes 0.
function toCount(value: unknown): number {
  let parsed = Number.NaN;
  if (typeof value === 'number') parsed = value;
  else if (typeof value === 'string' && /^\d+$/.test(value.trim())) parsed = Number(value.trim());
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
}

export function parseAlertSummary(raw: unknown): AlertSummary {
  const record: Record<string, unknown> = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const count = (key: string): number => toCount(record[key]);
  return {
    totalOpen: count('total_open'),
    criticalOpen: count('critical_open'),
    highOpen: count('high_open'),
    mediumOpen: count('medium_open'),
    lowOpen: count('low_open'),
    paymentAlerts: count('payment_alerts'),
    refundAlerts: count('refund_alerts'),
    hardwareAlerts: count('hardware_alerts'),
    bookingAlerts: count('booking_alerts'),
    slaBreached: count('sla_breached'),
    last24h: count('last_24h'),
    resolved24h: count('resolved_24h'),
  };
}

// The count shown next to Alerts in the sidebar: hidden when nothing is open, red when anything open is critical, otherwise amber.
export function alertBadge(summary: AlertSummary): AlertBadge | null {
  if (summary.totalOpen === 0) return null;
  return { count: summary.totalOpen, tone: summary.criticalOpen > 0 ? 'danger' : 'warning' };
}
