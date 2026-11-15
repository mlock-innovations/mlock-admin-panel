import type { DataTableColumn } from '@/components/data-table/DataTable';
import ToneTag from '@/components/shared/ToneTag';
import { formatDate, formatRupees } from '@/utils/formatters';
import { amountTone, signedAmountLabel, txLabel, txTone, type WalletTransaction } from '../lib/wallet-transactions';

// The columns of the transaction table. All wording and colours come from the tested lib functions.
// Type and description share one column (tag above, description below), so the table fits a narrow side-over without scrolling sideways.
export function buildWalletColumns(): DataTableColumn<WalletTransaction>[] {
  return [
    {
      key: 'date',
      header: 'Date',
      render: (tx) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(tx.created_at)}</span>,
    },
    {
      key: 'transaction',
      header: 'Transaction',
      render: (tx) => (
        <div className="space-y-1">
          <ToneTag tone={txTone(tx.type)}>{txLabel(tx.type)}</ToneTag>
          <span className="block w-40 truncate text-foreground" title={tx.description}>
            {tx.description}
          </span>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (tx) => (
        <span
          className={`whitespace-nowrap font-semibold tabular-nums ${amountTone(tx) === 'success' ? 'text-[var(--c-success)]' : 'text-foreground'}`}
        >
          {signedAmountLabel(tx)}
        </span>
      ),
    },
    {
      key: 'balanceAfter',
      header: 'Balance after',
      align: 'right',
      render: (tx) => <span className="whitespace-nowrap tabular-nums text-muted-foreground">{formatRupees(tx.balance_after_paise)}</span>,
    },
  ];
}
