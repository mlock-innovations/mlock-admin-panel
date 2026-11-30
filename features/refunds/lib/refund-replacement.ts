import { formatRupees } from '../../../utils/formatters';

// Plain sentences for a refund that failed at Razorpay and was paid into the customer's wallet instead.

/** The amount of the wallet refund as rupees, or plain words when it is not known. */
export function replacementAmountText(amountPaise: number | string | null | undefined): string {
  const paise = Number(amountPaise);
  return Number.isFinite(paise) && paise > 0 ? formatRupees(paise) : 'the same amount';
}

export function replacedNote(amountPaise: number | string | null | undefined): string {
  return `This refund failed at Razorpay. The customer was paid ${replacementAmountText(amountPaise)} into their wallet instead.`;
}

export function alertHandledText(amountPaise: number | string | null | undefined): string {
  return `Handled. The customer was paid ${replacementAmountText(amountPaise)} into their wallet instead, so nothing more needs to be done.`;
}

export function replacedByLabel(amountPaise: number | string | null | undefined): string {
  return `Wallet refund of ${replacementAmountText(amountPaise)}`;
}
