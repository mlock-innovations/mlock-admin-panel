'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import EntityLink from '@/components/shared/EntityLink';
import SectionCard from '@/components/shared/SectionCard';
import StackedDetails from '@/components/shared/StackedDetails';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { walletHref } from '@/utils/entity-links';
import { formatDate, formatRupees } from '@/utils/formatters';
import { emailState, languageLabel, storagePinState } from '../lib/user-detail';
import { hasUserPhone, relativeAgo, userPhoneLabel } from '../lib/user-display';
import type { UserDetail } from '../types/user.types';

const NONE = '\u2014';

// "5 min ago" for recent times, a full date for older ones, a dash when missing.
function whenLabel(iso: string | null | undefined, now: Date): string {
  if (!iso) return NONE;
  return relativeAgo(iso, now) ?? formatDate(iso);
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function VerifiedTag({ verified }: { verified: boolean }) {
  return verified ? <ToneTag tone="success">Verified</ToneTag> : <ToneTag tone="warning">Not verified</ToneTag>;
}

function CopyableId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
    } catch {
      // The clipboard is not available (for example on an insecure page). The id stays visible to select by hand.
    }
  }

  return (
    <span className="flex items-center justify-between gap-2">
      <span className="min-w-0 font-mono text-xs break-all">{id}</span>
      <Button type="button" variant="ghost" size="sm" onClick={() => void copy()} aria-label="Copy user ID">
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </span>
  );
}

// The left column of the user detail: wallet, contact, account facts and devices.
export function UserSummary({ detail }: { detail: UserDetail }) {
  const { user, wallet, devices } = detail;
  const [now] = useState(() => new Date());
  const email = emailState(user.email, user.email_verified_at);
  const pin = storagePinState(user);
  const phoneOnFile = hasUserPhone(user.phone_number);

  return (
    <>
      <section aria-label="Wallet" className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="bg-muted/50 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs font-medium text-muted-foreground">Wallet balance</div>
            {wallet?.is_locked ? <ToneTag tone="danger">Locked</ToneTag> : null}
          </div>
          <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-foreground">{formatRupees(wallet?.balance_paise ?? 0)}</div>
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
          </dl>
        ) : (
          <p className="border-t border-dashed border-border px-4 py-3 text-sm text-muted-foreground">This customer has no wallet yet.</p>
        )}
        <div className="border-t border-border px-4 py-2.5 text-sm">
          <EntityLink href={walletHref(user.id)} ariaLabel="Open this customer's wallet ledger">
            View full ledger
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
            { label: 'Storage PIN', value: <ToneTag tone={pin.tone}>{pin.label}</ToneTag> },
            { label: 'Language', value: languageLabel(user.preferred_language) },
            { label: 'Joined', value: formatDate(user.created_at) },
            { label: 'Last active', value: whenLabel(user.last_active_at, now) },
            { label: 'Last login', value: whenLabel(user.last_login_at, now) },
            { label: 'User ID', value: <CopyableId id={user.id} /> },
          ]}
        />
      </SectionCard>

      <SectionCard title="Devices">
        {devices.length === 0 ? (
          <p className="text-sm text-muted-foreground">No devices registered.</p>
        ) : (
          <StackedDetails
            items={devices.map((device) => ({
              id: device.id,
              label: capitalise(device.platform),
              value: `Last active ${whenLabel(device.last_active_at, now)}`,
            }))}
          />
        )}
      </SectionCard>
    </>
  );
}
