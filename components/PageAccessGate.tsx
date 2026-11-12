'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAdmin } from '@/lib/admin-context';
import { canViewPath, firstAllowedPage } from '@/lib/page-access';

const cardStyle: React.CSSProperties = {
  maxWidth: '460px', margin: '96px auto', padding: '28px', background: '#111',
  border: '1px solid #1e1e1e', borderRadius: '12px', textAlign: 'center',
};

const buttonStyle: React.CSSProperties = {
  marginTop: '18px', padding: '8px 18px', borderRadius: '6px', fontSize: '13px', fontWeight: '600',
  background: '#0071e3', border: 'none', color: '#fff', cursor: 'pointer',
};

// Wraps every admin page. A page the role cannot use is never rendered, so it never calls the backend.
// The backend still checks every request; this only gives a calm message instead of a "403" error.
// If the backend says there is no valid session (suspended, reset, expired), the person goes to sign in.
export default function PageAccessGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, loading } = useAdmin();

  const noSession = !loading && !admin;
  const allowed = admin ? canViewPath(admin.permissions, pathname) : false;
  const fallback = admin ? firstAllowedPage(admin.permissions) : null;
  const sendToLanding = !loading && !!admin && !allowed && pathname === '/dashboard' && fallback !== null;

  useEffect(() => {
    if (noSession) window.location.href = '/login';
  }, [noSession]);

  useEffect(() => {
    if (sendToLanding && fallback) router.replace(fallback.path);
  }, [sendToLanding, fallback, router]);

  if (loading || sendToLanding || noSession || !admin) {
    return (
      <div aria-busy="true" style={{ padding: '32px', color: '#666', fontSize: '13px' }}>
        {noSession ? 'Redirecting to sign in…' : ''}
      </div>
    );
  }

  if (allowed) return <>{children}</>;

  return (
    <div style={cardStyle}>
      <div style={{ fontSize: '16px', fontWeight: '600', color: '#fff' }}>
        {fallback ? 'Your role doesn’t include this page' : 'Your role doesn’t include any pages yet'}
      </div>
      <div style={{ fontSize: '13px', color: '#888', marginTop: '8px' }}>
        Ask an administrator if you need access.
      </div>
      {fallback && (
        <button type="button" style={buttonStyle} onClick={() => router.push(fallback.path)}>
          Go to {fallback.label}
        </button>
      )}
    </div>
  );
}
