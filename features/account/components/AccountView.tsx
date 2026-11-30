'use client';

import { useMemo, useState } from 'react';
import { KeyRound } from 'lucide-react';
import DataTable, { type DataTableColumn } from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import { initialsOf } from '@/components/layout/initials';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Field } from '@/components/shared/Field';
import IconTile from '@/components/shared/IconTile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { usePagination } from '@/hooks/usePagination';
import { useAdmin } from '@/lib/admin-context';
import { PASSWORD_MIN_LENGTH } from '@/lib/security/password-policy';
import { formatDate } from '@/utils/formatters';
import { changePassword } from '../api/account.api';
import { useMyActivity } from '../hooks/useMyActivity';
import { activityLabel, describeBrowser, validatePasswordChange } from '../lib/account-logic';
import type { ActivityEntry } from '../types/account.types';

const ACTIVITY_PAGE_SIZE = 8;

const ACTIVITY_COLUMNS: DataTableColumn<ActivityEntry>[] = [
  {
    key: 'when',
    header: 'When',
    className: 'whitespace-nowrap',
    render: (entry) => <span className="text-muted-foreground">{formatDate(entry.createdAt)}</span>,
  },
  { key: 'what', header: 'What happened', render: (entry) => <span className="text-foreground">{activityLabel(entry.action)}</span> },
  {
    key: 'from',
    header: 'From',
    render: (entry) => (
      <div>
        <div className="text-foreground">{entry.ipAddress ?? 'Unknown address'}</div>
        <div className="text-xs text-muted-foreground">{describeBrowser(entry.userAgent)}</div>
      </div>
    ),
  },
];

export function AccountView() {
  const { admin } = useAdmin();
  const { entries, loading, error, reload } = useMyActivity();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [changed, setChanged] = useState(false);

  const pagination = usePagination({ total: entries.length, pageSize: ACTIVITY_PAGE_SIZE });
  const pageIndex = Math.min(pagination.page, Math.max(0, pagination.totalPages - 1));
  const pageRows = useMemo(
    () => entries.slice(pageIndex * ACTIVITY_PAGE_SIZE, (pageIndex + 1) * ACTIVITY_PAGE_SIZE),
    [entries, pageIndex],
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    const problem = validatePasswordChange({ currentPassword, newPassword, confirm, code });
    if (problem) {
      setFormError(problem);
      return;
    }
    setSubmitting(true);
    try {
      await changePassword({ currentPassword, newPassword, code });
      setCurrentPassword('');
      setNewPassword('');
      setConfirm('');
      setCode('');
      setChanged(true);
      window.setTimeout(() => {
        window.location.href = '/login';
      }, 2500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not change your password. Please try again.');
      // An authenticator code works once, so always ask for a fresh one after a failed try.
      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer>
      <h1 className="sr-only">My account</h1>
      <div className="grid items-start gap-6 xl:grid-cols-[400px_minmax(0,1fr)]">
        <div className="space-y-6">
          <section aria-label="Your profile" className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <span
              aria-hidden="true"
              className="grid size-14 shrink-0 place-items-center rounded-full text-lg font-semibold"
              style={{ background: 'var(--c-info-bg)', border: '1px solid var(--c-info-border)', color: 'var(--c-accent)' }}
            >
              {admin ? initialsOf(admin.name) : '?'}
            </span>
            <div className="min-w-0">
              <div className="truncate text-base font-semibold text-foreground">{admin?.name ?? ''}</div>
              <div className="truncate text-sm text-muted-foreground">{admin?.email ?? ''}</div>
              {admin ? <span className="mt-1.5 inline-block rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">{admin.role}</span> : null}
            </div>
          </section>

          <section aria-label="Change your password" className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            {changed ? (
              <div role="status">
                <h2 className="text-base font-semibold text-foreground">Password changed</h2>
                <p className="mt-1 text-sm text-muted-foreground">For your safety you have been signed out everywhere. Taking you to the sign-in page…</p>
              </div>
            ) : (
              <>
                <div className="mb-5 flex items-start gap-3">
                  <IconTile icon={KeyRound} tone="info" size={36} />
                  <div>
                    <h2 className="text-base font-semibold text-foreground">Change your password</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">You will be signed out on every device and need to sign in again with the new password.</p>
                  </div>
                </div>
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
                  <Field id="current-password" label="Current password">
                    <Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} disabled={submitting} onChange={(e) => setCurrentPassword(e.target.value)} required />
                  </Field>
                  <Field id="new-password" label="New password" hint={`At least ${PASSWORD_MIN_LENGTH} characters. A long phrase works well.`}>
                    <Input id="new-password" type="password" autoComplete="new-password" value={newPassword} disabled={submitting} onChange={(e) => setNewPassword(e.target.value)} required />
                  </Field>
                  <Field id="confirm-password" label="Type the new password again">
                    <Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} disabled={submitting} onChange={(e) => setConfirm(e.target.value)} required />
                  </Field>
                  <Field id="authenticator-code" label="Authenticator code" hint="The 6-digit code from your authenticator app. Backup codes cannot be used here.">
                    <Input id="authenticator-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} disabled={submitting} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required />
                  </Field>
                  {formError ? (
                    <div role="alert">
                      <ErrorBanner message={formError} />
                    </div>
                  ) : null}
                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {submitting ? 'Changing password…' : 'Change password'}
                  </Button>
                </form>
              </>
            )}
          </section>
        </div>

        <TableCard>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold text-foreground">Your recent activity</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Sign-ins and changes made with your account, newest first.</p>
          </div>
          {loading ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="space-y-3 p-5">
              <div role="alert">
                <ErrorBanner message={error} />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
                Try again
              </Button>
            </div>
          ) : entries.length === 0 ? (
            <EmptyState title="No activity yet" description="Your sign-ins and changes will appear here." />
          ) : (
            <>
              <DataTable ariaLabel="Your recent activity" columns={ACTIVITY_COLUMNS} rows={pageRows} rowKey={(entry) => entry.id} />
              <Pagination
                page={pageIndex + 1}
                pageCount={pagination.totalPages}
                from={pagination.from}
                to={pagination.to}
                total={entries.length}
                onPageChange={(page) => pagination.goToPage(page - 1)}
                itemLabel="actions"
              />
            </>
          )}
        </TableCard>
      </div>
    </PageContainer>
  );
}
