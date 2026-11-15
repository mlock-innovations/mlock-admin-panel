import Link from 'next/link';
import { BellRing } from 'lucide-react';
import { TONE_COLOR } from '@/components/shared/tone';
import type { AlertBadge } from '@/features/alerts/lib/alert-summary';
import { badgeText } from '../status-summary';
import './topbar.css';

// Opens the Alerts page and shows how many alerts are open.
export function AlertsBell({ badge }: { badge: AlertBadge | null }) {
  const count = badge?.count ?? 0;
  const label = count > 0 ? `Alerts, ${count} open` : 'Alerts';
  return (
    <Link href="/alerts" className="mlock-topbar-btn mlock-bell" aria-label={label} title={label}>
      <BellRing size={17} aria-hidden="true" />
      {badge && count > 0 ? (
        <span aria-hidden="true" className="mlock-bell__count" style={{ background: TONE_COLOR[badge.tone] }}>
          {badgeText(count)}
        </span>
      ) : null}
    </Link>
  );
}
