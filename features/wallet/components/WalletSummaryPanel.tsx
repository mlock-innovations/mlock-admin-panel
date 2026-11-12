'use client';

import { useState } from 'react';
import CopyableValue from '@/components/shared/CopyableValue';
import EntityLink from '@/components/shared/EntityLink';
import MeterBar from '@/components/shared/MeterBar';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { percentOf } from '@/lib/percent';
import { userDetailHref } from '@/utils/entity-links';
import { formatDate, formatRupees } from '@/utils/formatters';
import { emailState } from '../../users/lib/user-detail';
import { hasUserPhone, relativeAgo, userPhoneLabel } from '../../users/lib/user-display';
import type { UserDetail } from '../../users/types/user.types';
import { WALLET_CAP_PAISE } from '../lib/wallet-overview';

const NONE = '\u2014';

// "5 min ago" for recent times, a full date for older ones, a dash when missing.
function whenLabel(iso: string | null | undefined, now: Date): string {
  if (!iso) return NONE;
  return relativeAgo(iso, now) ?? formatDate(iso);
}

function VerifiedTag({ verified }: { verified: boolean }) {
  return verified ? <ToneTag tone="success">Verified</ToneTag> : <ToneTag tone="warning">Not verified</ToneTag>;
}

interface WalletSummaryPanelProps {
  detail: UserDetail;
  /** Total of the customer's pending charges, or null while they are not loaded. */
  pendingTotalPaise: number | null;
}

// The left column of the wallet detail: balance and limit, what was added and spent, contact and account facts.
export function WalletSummaryPanel({ detail, pendingTotalPaise }: WalletSummaryPanelProps) {
  const { user, wallet } = detail;
  const [now] = useState(() => new Date());
  const email = emailState(user.email, user.email_verified_at);
  const phoneOnFile = hasUserPhone(user.phone_number);
  const balance = wallet?.balance_paise ?? 0;
  const percent = percentOf(balance, WALLET_CAP_PAISE);

  return (
    <>
      <section aria-label="Wallet balance" className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="bg-muted/50 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-medium text-muted-foreground">Wallet balance</div>
            {wallet?.is_locked ? <ToneTag tone="danger">Locked</ToneTag> : null}
          </div>
          <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-foreground">{formatRupees(balance)}</div>
          {wallet ? (
            <div className="mt-3">
              <MeterBar
                value={percent}
                label={`Wallet balance against the ${formatRupees(WALLET_CAP_PAISE)} limit`}
                tone={percent >= 100 ? 'warning' : 'info'}
                width="100%"
              />
              <div className="mt-1.5 text-xs text-muted-foreground">
                {percent}% of the {formatRupees(WALLET_CAP_PAISE)} limit
              </div>
            </div>
          ) : null}
        </div>
        {wallet ? (
          <dl className="space-y-2 border-t border-dashed border-border px-4 py-3 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Total added</dt>
              <dd className="font-medium tabular-nums text-foreground">{formatRupees(wallet.total_credited_paise)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">Total spent</dt>
              <dd className="font-medium tabular-nums text-foreground">{formatRupees(wallet.total_debited_paise)}</dd>
            </div>
            {pendingTotalPaise !== null && pendingTotalPaise > 0 ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Pending charges</dt>
                <dd className="font-medium tabular-nums text-[var(--c-danger-text)]">{formatRupees(pendingTotalPaise)}</dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="border-t border-dashed border-border px-4 py-3 text-sm text-muted-foreground">This customer has no wallet yet.</p>
        )}
        <div className="border-t border-border px-4 py-2.5 text-sm">
          <EntityLink href={userDetailHref(user.id)} ariaLabel="Open this customer's profile">
            View customer
          </EntityLink>
        </div>
      </section>

      <SectionCard title="Contact">
        <StackedDetails
          items={[
            {
              label: 'Phone',
              value: (
                <span className="flex flex-wrap items-center gap-2">
                  {userPhoneLabel(user.phone_number)}
                  {phoneOnFile ? <VerifiedTag verified={user.is_phone_verified} /> : null}
                </span>
              ),
            },
            {
              label: 'Email',
              value: (
                <span className="flex flex-wrap items-center gap-2">
                  {email.text}
                  {email.verified === null ? null : <VerifiedTag verified={email.verified} />}
                </span>
              ),
            },
          ]}
        />
      </SectionCard>

      <SectionCard title="Account">
        <StackedDetails
          items={[
            { label: 'Joined', value: formatDate(user.created_at) },
            { label: 'Last active', value: whenLabel(user.last_active_at, now) },
            { label: 'User ID', value: <CopyableValue value={user.id} label="user ID" /> },
          ]}
        />
      </SectionCard>
    </>
  );
}
