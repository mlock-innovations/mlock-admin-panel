import Link from 'next/link';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import type { NavItem } from '../nav-config';
import { badgeText } from '../status-summary';
import './sidebar.css';

export interface NavBadge {
  count: number;
  tone: Tone;
  /** What a screen reader says, for example "12 open alerts". */
  label: string;
}

interface SidebarItemProps {
  item: NavItem;
  active: boolean;
  /** A live count shown at the right edge, such as the open alerts. */
  badge?: NavBadge | null | undefined;
}

export function SidebarItem({ item, active, badge }: SidebarItemProps) {
  const Icon = item.icon;
  return (
    <Link
      href={item.path}
      aria-current={active ? 'page' : undefined}
      className={item.isDanger ? 'mlock-nav-item mlock-nav-item--danger' : 'mlock-nav-item'}
    >
      <Icon size={18} className="mlock-nav-item__icon" aria-hidden="true" />
      <span>{item.label}</span>
      {badge ? (
        <span className="mlock-nav-item__badge">
          <span className="sr-only">{badge.label}</span>
          <span aria-hidden="true">
            <ToneTag tone={badge.tone}>{badgeText(badge.count)}</ToneTag>
          </span>
        </span>
      ) : null}
    </Link>
  );
}
