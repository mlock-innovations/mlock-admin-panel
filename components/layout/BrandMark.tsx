import './sidebar/sidebar.css';

/** The MLock mark: a bank of four locker doors, one in use. Uses theme colours only. */
export function BrandMark() {
  return (
    <div className="mlock-sidebar__logo" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
        <rect x="1" y="1" width="7" height="7" rx="1.8" opacity="0.45" />
        <rect x="10" y="1" width="7" height="7" rx="1.8" opacity="0.45" />
        <rect x="1" y="10" width="7" height="7" rx="1.8" opacity="0.45" />
        <rect x="10" y="10" width="7" height="7" rx="1.8" />
      </svg>
    </div>
  );
}
