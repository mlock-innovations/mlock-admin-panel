import { ChevronDown } from 'lucide-react';
import { isPathActive, type NavSection } from '../nav-config';
import { SidebarItem } from './SidebarItem';
import './sidebar.css';

interface SidebarGroupProps {
  section: NavSection;
  open: boolean;
  pathname: string;
  onToggle: (name: string) => void;
}

export function SidebarGroup({ section, open, pathname, onToggle }: SidebarGroupProps) {
  const hasActive = section.items.some((item) => isPathActive(pathname, item.path));
  const itemsId = `sidebar-group-${section.name.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div className="mlock-nav-group">
      <button
        type="button"
        className="mlock-nav-group__header"
        aria-expanded={open}
        aria-controls={itemsId}
        data-has-active={hasActive}
        onClick={() => onToggle(section.name)}
      >
        <span>{section.name}</span>
        <ChevronDown size={14} className="mlock-nav-group__chevron" aria-hidden="true" />
      </button>
      {open && (
        <div id={itemsId} className="mlock-nav-group__items">
          {section.items.map((item) => (
            <SidebarItem key={item.path} item={item} active={isPathActive(pathname, item.path)} />
          ))}
        </div>
      )}
    </div>
  );
}
