'use client';

import { useState } from 'react';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { canAccess, useAdmin } from '@/lib/admin-context';
import { syncPaymentRefunds } from '../api/refund-sync.api';
import { canSyncRefunds, syncNotice } from '../lib/refund-sync';
import type { SyncNotice } from '../lib/refund-sync';

interface SyncRefundsControlProps {
  paymentId: string;
  razorpayPaymentId: string | null | undefined;
  /** Reloads the payment and its refunds after a sync. A problem while reloading is shown by the page itself. */
  onSynced: () => Promise<void>;
}

// The "Sync with Razorpay" button on a payment, and the plain-language answer once Razorpay has replied.
// It is the safety net for refunds made directly in the Razorpay dashboard, or whose status update never arrived.
export function SyncRefundsControl({ paymentId, razorpayPaymentId, onSynced }: SyncRefundsControlProps) {
  const { admin } = useAdmin();
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<SyncNotice | null>(null);

  const canWrite = canAccess(admin?.permissions ?? {}, 'payments', 'refund');
  const allowed = canSyncRefunds({ razorpay_payment_id: razorpayPaymentId }, canWrite);
  if (!allowed && !notice) return null;

  async function run(): Promise<void> {
    if (syncing) return;
    setSyncing(true);
    setNotice(null);
    try {
      setNotice(syncNotice(await syncPaymentRefunds(paymentId)));
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'The sync failed. Nothing was changed.', isProblem: true });
      setSyncing(false);
      return;
    }
    setSyncing(false);
    try {
      await onSynced();
    } catch {
      // The page shows its own reload problem; the sync itself worked.
    }
  }

  return (
    <SectionCard title="Refunds in Razorpay">
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Ask Razorpay for every refund on this payment. Refunds made directly in the Razorpay dashboard are added here, and any whose status was missed are updated.
        </p>
        {notice ? (
          <p role="status" className={notice.isProblem ? 'text-sm text-[var(--c-danger-text)]' : 'text-sm text-foreground'}>
            {notice.text}
          </p>
        ) : null}
        {allowed ? (
          <Button type="button" variant="outline" size="sm" disabled={syncing} onClick={() => void run()}>
            {syncing ? 'Syncing\u2026' : 'Sync with Razorpay'}
          </Button>
        ) : null}
      </div>
    </SectionCard>
  );
}
