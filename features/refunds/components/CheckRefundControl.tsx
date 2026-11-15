'use client';

import { useState } from 'react';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { canAccess, useAdmin } from '@/lib/admin-context';
import { checkRefundWithRazorpay } from '../api/refund-check.api';
import { canCheckRefund, checkNotice } from '../lib/refund-check';
import type { CheckNotice } from '../lib/refund-check';

interface CheckRefundControlProps {
  refundId: string;
  status: string;
  method?: string | null | undefined;
  /** Reloads the refund after a check. A problem while reloading is shown by the page itself. */
  onChecked: () => Promise<void>;
  /** Wraps the control in its own titled card, for the refund page. Without it, only the button and message show. */
  framed?: boolean;
}

// The "Check with Razorpay" button for a pending refund, and the plain-language answer once Razorpay has replied.
// The answer stays on screen after the status changes, because the refund is no longer pending by then.
export function CheckRefundControl({ refundId, status, method, onChecked, framed = false }: CheckRefundControlProps) {
  const { admin } = useAdmin();
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<CheckNotice | null>(null);

  const canWrite = canAccess(admin?.permissions ?? {}, 'payments', 'refund');
  const allowed = canCheckRefund({ status, method }, canWrite);
  if (!allowed && !notice) return null;

  async function run(): Promise<void> {
    if (checking) return;
    setChecking(true);
    setNotice(null);
    try {
      setNotice(checkNotice(await checkRefundWithRazorpay(refundId)));
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'The check failed. Nothing was changed.', isProblem: true });
      setChecking(false);
      return;
    }
    setChecking(false);
    try {
      await onChecked();
    } catch {
      // The page shows its own reload problem; the check itself worked.
    }
  }

  const body = (
    <div className={framed ? 'space-y-3' : 'mt-3 space-y-3'}>
      {framed ? <p className="text-sm text-muted-foreground">Ask Razorpay what happened to this refund. If its status changed, it is updated here.</p> : null}
      {notice ? (
        <p role="status" className={notice.isProblem ? 'text-sm text-[var(--c-danger-text)]' : 'text-sm text-foreground'}>
          {notice.text}
        </p>
      ) : null}
      {allowed ? (
        <Button type="button" variant="outline" size="sm" disabled={checking} onClick={() => void run()}>
          {checking ? 'Checking\u2026' : 'Check with Razorpay'}
        </Button>
      ) : null}
    </div>
  );

  return framed ? <SectionCard title="Check with Razorpay">{body}</SectionCard> : body;
}
