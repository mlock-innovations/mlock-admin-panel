'use client';

import type { ReactNode } from 'react';
import SlideOver from '@/components/overlay/SlideOver';
import { LifecycleTracePanel } from '@/components/shared/LifecycleTracePanel';
import ToneTag from '@/components/shared/ToneTag';
import type { LifecycleTraceEntry } from '@/types/common.types';
import { formatDate, formatRupees } from '@/utils/formatters';
import { TOPUP_TRACE_EMPTY_MESSAGE, balanceBeforePaise, referenceLabel } from '../lib/wallet-transaction-detail';
import { amountTone, signedAmountLabel, txLabel, txTone, type WalletTransaction } from '../lib/wallet-transactions';

interface WalletTransactionPanelProps {
  transaction: WalletTransaction;
  /** Razorpay steps matched to this top-up, if any. Only top-ups can have them. */
  trace: LifecycleTraceEntry[] | undefined;
  onClose: () => void;
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-right text-foreground">{children}</dd>
    </div>
  );
}

// The detail panel for one wallet transaction: what happened, the balance around it and, for a top-up, the Razorpay steps.
export function WalletTransactionPanel({ transaction, trace, onClose }: WalletTransactionPanelProps) {
  const before = balanceBeforePaise(transaction);
  const isTopup = transaction.type === 'credit_topup';
  const hasTrace = trace !== undefined && trace.length > 0;

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Transaction"
      subtitle={formatDate(transaction.created_at)}
      headerExtra={<ToneTag tone={txTone(transaction.type)}>{txLabel(transaction.type)}</ToneTag>}
    >
      <div className="space-y-6">
        <div>
          <div className="text-xs text-muted-foreground">Amount</div>
          <div
            className={`mt-1 text-3xl font-semibold tabular-nums ${amountTone(transaction) === 'success' ? 'text-[var(--c-success)]' : 'text-foreground'}`}
          >
            {signedAmountLabel(transaction)}
          </div>
        </div>

        <dl className="divide-y divide-border rounded-xl border border-border">
          <DetailRow label="Balance before">{before === null ? '—' : formatRupees(before)}</DetailRow>
          <DetailRow label="Balance after">{formatRupees(transaction.balance_after_paise)}</DetailRow>
          <DetailRow label="Linked to">{referenceLabel(transaction)}</DetailRow>
          <DetailRow label="Description">{transaction.description}</DetailRow>
          <DetailRow label="Transaction ID">
            <span className="font-mono text-xs">{transaction.id}</span>
          </DetailRow>
        </dl>

        {isTopup ? (
          <section aria-label="Razorpay timeline">
            <h3 className="mb-3 text-sm font-semibold text-foreground">Razorpay timeline</h3>
            {hasTrace ? (
              <LifecycleTracePanel entries={trace} title="Top-up steps" />
            ) : (
              <p className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">{TOPUP_TRACE_EMPTY_MESSAGE}</p>
            )}
          </section>
        ) : null}
      </div>
    </SlideOver>
  );
}
