import { formatRupees } from '../../../utils/formatters';
import { rupeesToPaise } from '../../users/lib/user-display';

export const REASON_MIN = 3;
export const REASON_MAX = 500;
const AMOUNT_FORMAT_ERROR = 'Enter a positive amount with at most 2 decimals.';

export interface DeductionInput {
  amountText: string;
  reasonText: string;
  balancePaise: number;
  isLocked: boolean;
}

// ok: true means the form is complete and safe to review. ok: false carries what to show:
// an error only for something typed wrongly, and nothing for a field not yet filled in.
export type DeductionCheck =
  | { ok: true; amountPaise: number; reason: string; balanceAfterPaise: number }
  | { ok: false; amountError: string | null; reasonError: string | null; locked: boolean };

export function checkDeduction(input: DeductionInput): DeductionCheck {
  const { amountText, reasonText, balancePaise, isLocked } = input;

  let amountPaise: number | null = null;
  let amountError: string | null = null;
  if (amountText.trim() !== '') {
    const parsed = rupeesToPaise(amountText);
    if (parsed === null) {
      amountError = AMOUNT_FORMAT_ERROR;
    } else if (parsed > balancePaise) {
      amountError = `The wallet holds only ${formatRupees(balancePaise)}. You cannot deduct more than that.`;
    } else {
      amountPaise = parsed;
    }
  }

  const reason = reasonText.trim();
  let reasonValid = false;
  let reasonError: string | null = null;
  if (reason.length > 0) {
    if (reason.length < REASON_MIN) {
      reasonError = `Add a reason of at least ${REASON_MIN} characters.`;
    } else if (reason.length > REASON_MAX) {
      reasonError = `Keep the reason to ${REASON_MAX} characters or fewer.`;
    } else {
      reasonValid = true;
    }
  }

  if (!isLocked && amountPaise !== null && reasonValid) {
    return { ok: true, amountPaise, reason, balanceAfterPaise: balancePaise - amountPaise };
  }
  return { ok: false, amountError, reasonError, locked: isLocked };
}

export function deductionSuccessMessage(debitedPaise: number, newBalancePaise: number): string {
  return `Deducted ${formatRupees(debitedPaise)}. New balance: ${formatRupees(newBalancePaise)}.`;
}
