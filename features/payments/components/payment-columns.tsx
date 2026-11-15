import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import EntityCell from '@/components/shared/EntityCell';
import ToneTag from '@/components/shared/ToneTag';
import { formatDate, formatRupees, formatShortId } from '@/utils/formatters';
import {
  describeCustomer,
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  paymentTypeTone,
  shortGatewayRef,
} from '../lib/payment-display';
import type { Payment } from '../types/payment.types';

export function buildPaymentColumns(onOpen: (payment: Payment) => void): DataTableColumn<Payment>[] {
  return [
    {
      key: 'date',
      header: 'Date',
      render: (payment) => <span className="whitespace-nowrap text-sm text-foreground">{formatDate(payment.created_at)}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (payment) => {
        const customer = describeCustomer(payment.user_name, payment.user_phone, Boolean(payment.user_id));
        return <EntityCell primary={customer.primary} secondary={customer.secondary} />;
      },
    },
    {
      key: 'type',
      header: 'Type',
      render: (payment) => <ToneTag tone={paymentTypeTone(payment.payment_type)}>{paymentTypeLabel(payment.payment_type)}</ToneTag>,
    },
    {
      key: 'reference',
      header: 'Reference',
      render: (payment) => (
        <div className="min-w-0">
          {payment.invoice_number ? <div className="font-mono text-xs text-foreground">{payment.invoice_number}</div> : null}
          <div className={payment.invoice_number ? 'mt-0.5 font-mono text-xs text-muted-foreground' : 'font-mono text-xs text-muted-foreground'}>
            {shortGatewayRef(payment.razorpay_payment_id)}
          </div>
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      render: (payment) => <span className="text-muted-foreground">{paymentMethodLabel(payment.payment_method)}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (payment) => <span className="whitespace-nowrap font-medium text-foreground">{formatRupees(payment.amount_paise)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (payment) => (
        <div className="min-w-0">
          <ToneTag tone={paymentStatusTone(payment.status)}>{paymentStatusLabel(payment.status)}</ToneTag>
          {payment.failure_reason ? (
            <div className="mt-1 max-w-48 truncate text-xs text-destructive" title={payment.failure_reason}>
              {payment.failure_reason}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      className: 'w-24',
      render: (payment) => (
        <RowViewButton ariaLabel={`View payment ${payment.invoice_number ?? formatShortId(payment.id)}`} onView={() => onOpen(payment)} />
      ),
    },
  ];
}
