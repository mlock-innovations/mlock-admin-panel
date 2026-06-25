// ─── Formatters ───────────────────────────────────────────────────────────────
// Pure functions for displaying data. No React, no API calls.
// Import these anywhere you need to display money, dates, or durations.

// Converts paise (integer) to a rupee string — ₹1,234.00
// All monetary amounts in MLock are stored as paise (integers).
// Never pass a float to this function.
export function formatRupees(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Converts paise to a short rupee string without decimals — ₹1,234
// Use this for dashboard cards and compact displays.
export function formatRupeesShort(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

// Formats an ISO datetime string to a human-readable Indian locale string
// Example: "15 Jan 2024, 02:30 PM"
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

// Formats an ISO datetime string to date only — "15 Jan 2024"
export function formatDateOnly(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Formats an ISO datetime string to time only — "02:30 PM"
export function formatTimeOnly(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

// Converts a duration in minutes to a human-readable string
// Examples: 45 → "45 min", 90 → "1h 30m", 120 → "2h"
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// Formats a number with Indian comma grouping — 1234567 → "12,34,567"
export function formatNumber(value: number): string {
  return value.toLocaleString('en-IN');
}

// Formats a percentage — 0.756 → "75.6%" or 75.6 → "75.6%"
// Pass raw decimal (0–1) if isDecimal is true, otherwise pass 0–100
export function formatPercent(value: number, isDecimal = false): string {
  const pct = isDecimal ? value * 100 : value;
  return `${pct.toFixed(1)}%`;
}

// Returns a relative time string — "2 hours ago", "just now", "3 days ago"
export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days !== 1 ? 's' : ''} ago`;
}

// Truncates a UUID to its last 8 characters for compact display
// Example: "a1b2c3d4-e5f6-..." → "E5F6A1B2"
export function formatShortId(uuid: string): string {
  return uuid.slice(-8).toUpperCase();
}
