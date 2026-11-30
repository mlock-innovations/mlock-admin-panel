import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Crumb } from '../nav-config';
import './topbar.css';

interface BreadcrumbsProps {
  crumbs: Crumb[];
}

export function Breadcrumbs({ crumbs }: BreadcrumbsProps) {
  if (crumbs.length === 0) return <div />;
  return (
    <nav aria-label="Breadcrumb">
      <ol className="mlock-crumbs">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={crumb.label} className="mlock-crumbs__item">
              {index > 0 && <ChevronRight size={14} className="mlock-crumbs__sep" aria-hidden="true" />}
              {last ? (
                <span aria-current="page" className="mlock-crumbs__current">{crumb.label}</span>
              ) : crumb.href ? (
                <Link href={crumb.href} className="mlock-crumbs__link">{crumb.label}</Link>
              ) : (
                <span>{crumb.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
