// "Refund to wallet instead": when a refund failed at Razorpay, an admin can pay the same amount into the
// customer's wallet. This file decides when the button is offered and holds the plain-language wording.

export interface ReplaceableRefund {
  status: string;
  method?: string | null | undefined;
  /** The wallet refund that already replaced this one, if any. A refund is replaced only once. */
  replacedByRefundId?: string | null | undefined;
}

export interface ReplacePermissions {
  canWritePayments: boolean;
  canReconcileWallet: boolean;
}

/**
 * Offered only for a failed refund that was meant for the original payment method (a refund with no recorded
 * method is an older Razorpay refund). A pending refund might still succeed, so it never qualifies.
 * Putting money into a wallet needs both payment write access and wallet reconciliation access.
 */
export function canReplaceWithWallet(refund: ReplaceableRefund, permissions: ReplacePermissions): boolean {
  return permissions.canWritePayments && permissions.canReconcileWallet && refund.status === 'failed' && refund.method !== 'wallet' && !refund.replacedByRefundId;
}

export function formatRupees(paise: number): string {
  return `\u20b9${(paise / 100).toFixed(2)}`;
}

export interface ConfirmCopy {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
}

export function confirmCopy(amountPaise: number): ConfirmCopy {
  const amount = formatRupees(amountPaise);
  return {
    title: `Pay ${amount} into the customer\u2019s wallet instead?`,
    body: `This adds ${amount} to the customer\u2019s MLock wallet and sends them a message about it. It can be done only once for this refund and cannot be undone.`,
    confirmLabel: 'Yes, refund to wallet',
    cancelLabel: 'Cancel',
  };
}

export interface ReplaceResult {
  customerNotified: boolean;
  /** The backend's own plain sentence about what happened. */
  note: string;
  amountPaise: number;
}

export interface ReplaceNotice {
  text: string;
  /** True when the admin has something to follow up on, so the message can be shown as a warning. */
  isProblem: boolean;
}

export function replaceNotice(result: ReplaceResult): ReplaceNotice {
  if (result.customerNotified) {
    return {
      text: `Done. ${formatRupees(result.amountPaise)} was added to the customer\u2019s wallet and the customer has been told.`,
      isProblem: false,
    };
  }
  return { text: result.note, isProblem: true };
}
