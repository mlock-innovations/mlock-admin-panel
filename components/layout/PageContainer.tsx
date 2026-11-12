import type { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
  /** Optional width cap in pixels for pages that read better narrow. Leave it out for full width. */
  maxWidth?: number;
}

// The padding and width rule shared by every page, so no page decides its own.
export default function PageContainer({ children, maxWidth }: PageContainerProps) {
  return (
    <div className="p-8" style={maxWidth ? { maxWidth } : undefined}>
      {children}
    </div>
  );
}
