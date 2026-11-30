import Link from 'next/link';
import { TONE_COLOR, type Tone } from '@/components/shared/tone';
import { alertsLine, emergencyLine, type StatusLine } from '../status-summary';
import './sidebar.css';

interface SidebarStatusProps {
  /** Null when this person's role cannot see alerts, so the row is left out. */
  alertCount: number | null;
  /** The colour of the Alerts badge, so the dot here matches it. */
  alertTone?: Tone | undefined;
  /** Null when this person's role cannot see the Emergency page, so the row is left out. */
  emergencyCount: number | null;
}

function StatusRow({ line }: { line: StatusLine }) {
  return (
    <li className="mlock-status__row">
      <span aria-hidden="true" className="mlock-status__dot" style={{ background: TONE_COLOR[line.tone] }} />
      <span>{line.text}</span>
    </li>
  );
}

// A small card at the foot of the sidebar: what needs attention right now, with one button to go and deal with it.
export function SidebarStatus({ alertCount, alertTone, emergencyCount }: SidebarStatusProps) {
  if (alertCount === null && emergencyCount === null) return null;
  const inEmergency = emergencyCount !== null && emergencyCount > 0;
  const hasAlerts = alertCount !== null && alertCount > 0;
  const action = inEmergency ? { href: '/emergency', label: 'Open emergency control' } : hasAlerts ? { href: '/alerts', label: 'Review alerts' } : null;

  return (
    <section className="mlock-status" aria-label="Live status">
      <h2 className="mlock-status__title">Live status</h2>
      <ul className="mlock-status__list">
        {emergencyCount !== null ? <StatusRow line={emergencyLine(emergencyCount)} /> : null}
        {alertCount !== null ? <StatusRow line={alertsLine(alertCount, alertTone)} /> : null}
      </ul>
      {action ? (
        <Link href={action.href} className="mlock-status__action">
          {action.label}
        </Link>
      ) : null}
    </section>
  );
}
