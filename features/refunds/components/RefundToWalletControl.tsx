'use client';

import { useState } from 'react';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { canAccess, useAdmin } from '@/lib/admin-context';
import { replaceRefundWithWallet } from '../api/refund-to-wallet.api';
import { canReplaceWithWallet, confirmCopy, replaceNotice } from '../lib/refund-to-wallet';
import type { ReplaceNotice } from '../lib/refund-to-wallet';

interface RefundToWalletControlProps {
  refundId: string;
  status: string;
  method?: string | null | undefined;
  amountPaise: number;
  /** The wallet refund that already replaced this one, if any. The button is hidden once it exists. */
  replacedByRefundId?: string | null | undefined;
  /** Reloads the refund after the wallet refund. A problem while reloading is shown by the page itself. */
  onDone: () => Promise<void>;
  /** Wraps the control in its own titled card, for the refund page. Without it, only the controls and message show. */
  framed?: boolean;
}

// "Refund to wallet instead" for a refund that failed at Razorpay: ask first, then pay the same amount into
// the customer's wallet and tell the customer. The answer stays on screen afterwards, and the button is
// hidden so the same refund is not replaced twice (the server refuses a second one anyway).
export function RefundToWalletControl({ refundId, status, method, amountPaise, replacedByRefundId, onDone, framed = false }: RefundToWalletControlProps) {
  const { admin } = useAdmin();
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);
  const [finished, setFinished] = useState(false);
  const [notice, setNotice] = useState<ReplaceNotice | null>(null);

  const permissions = admin?.permissions ?? {};
  const allowed = canReplaceWithWallet(
    { status, method, replacedByRefundId },
    { canWritePayments: canAccess(permissions, 'payments', 'refund'), canReconcileWallet: canAccess(permissions, 'wallet', 'reconciliation') },
  );
  if (!allowed && !notice) return null;

  const copy = confirmCopy(amountPaise);

  async function run(): Promise<void> {
    if (working) return;
    setWorking(true);
    setNotice(null);
    try {
      setNotice(replaceNotice(await replaceRefundWithWallet(refundId)));
      setFinished(true);
      setConfirming(false);
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'The refund could not be moved to the wallet. Nothing was changed.', isProblem: true });
      setWorking(false);
      return;
    }
    setWorking(false);
    try {
      await onDone();
    } catch {
      // The page shows its own reload problem; the wallet refund itself worked.
    }
  }

  const showButton = allowed && !finished && !confirming;
  const body = (
    <div className={framed ? 'space-y-3' : 'mt-3 space-y-3'}>
      {framed ? (
        <p className="text-sm text-muted-foreground">
          Razorpay could not send this refund. You can pay the same amount into the customer&rsquo;s wallet instead. The customer is told.
        </p>
      ) : null}
      {notice ? (
        <p role="status" className={notice.isProblem ? 'text-sm text-[var(--c-danger-text)]' : 'text-sm text-foreground'}>
          {notice.text}
        </p>
      ) : null}
      {allowed && !finished && confirming ? (
        <div className="space-y-3 rounded-lg border border-border p-3">
          <p className="text-sm font-medium text-foreground">{copy.title}</p>
          <p className="text-sm text-muted-foreground">{copy.body}</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={working} onClick={() => void run()}>
              {working ? 'Refunding\u2026' : copy.confirmLabel}
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={working} onClick={() => setConfirming(false)}>
              {copy.cancelLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {showButton ? (
        <Button type="button" variant="outline" size="sm" onClick={() => setConfirming(true)}>
          Refund to wallet instead
        </Button>
      ) : null}
    </div>
  );

  return framed ? <SectionCard title="Refund to wallet instead">{body}</SectionCard> : body;
}
