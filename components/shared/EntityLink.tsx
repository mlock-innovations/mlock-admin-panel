import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';

interface EntityLinkProps {
  href: string;
  children: ReactNode;
  /** Screen-reader text, e.g. "Open Saif in Users". */
  ariaLabel?: string;
}

// A link from one record to another page's detail view (user, locker, payment).
export default function EntityLink({ href, children, ariaLabel }: EntityLinkProps) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="group inline-flex items-center gap-1 rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="break-words">{children}</span>
      <ArrowUpRight
        aria-hidden="true"
        className="size-3.5 shrink-0 opacity-70 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
    </Link>
  );
}
