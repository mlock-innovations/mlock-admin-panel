import { describe, expect, it } from 'vitest';
import {
  DUE_STATUS_LABEL,
  DUE_STATUS_TONE,
  checkWaiveReason,
  describeDue,
  dueReasonLabel,
  dueRemainingPaise,
  duesSummary,
  waiveButtonLabel,
} from '../../features/wallet/lib/booking-dues';
import type { BookingDueRow, UserDuesData } from '../../features/wallet/types/wallet.types';
import { formatDate } from '../../utils/formatters';

const RAISED = '2026-10-10T13:05:15.000Z';
const CLEARED = '2026-10-10T13:06:39.000Z';

function due(overrides: Partial<BookingDueRow> = {}): BookingDueRow {
  return {
    id: 'd1',
    booking_id: 'b1',
    invoice_number: 'MLK-2610-00004363',
    total_due_paise: 134,
    amount_paid_paise: 0,
    reason: 'door_open_extra',
    status: 'pending',
    created_at: RAISED,
    updated_at: RAISED,
    cleared_at: null,
    waive: null,
    payments: [],
    ...overrides,
  };
}

describe('dueReasonLabel', () => {
  it('names the reasons the backend writes', () => {
    expect(dueReasonLabel('overtime_shortfall')).toBe('Overtime');
    expect(dueReasonLabel('door_open_extra')).toBe('Door left open');
  });

  it('makes an unknown reason readable', () => {
    expect(dueReasonLabel('late_return_fee')).toBe('Late return fee');
    expect(dueReasonLabel('')).toBe('Charge');
  });
});

describe('status labels and tones', () => {
  it('has a label and a tone for every status', () => {
    expect(DUE_STATUS_LABEL).toEqual({ pending: 'Pending', cleared: 'Cleared', waived: 'Waived' });
    expect(DUE_STATUS_TONE).toEqual({ pending: 'warning', cleared: 'success', waived: 'neutral' });
  });
});

describe('dueRemainingPaise and waiveButtonLabel', () => {
  it('is what is still owed', () => {
    expect(dueRemainingPaise(due({ total_due_paise: 400, amount_paid_paise: 100 }))).toBe(300);
  });

  it('is never negative', () => {
    expect(dueRemainingPaise(due({ total_due_paise: 100, amount_paid_paise: 250 }))).toBe(0);
  });

  it('puts the remaining amount on the waive button', () => {
    expect(waiveButtonLabel(due({ total_due_paise: 400, amount_paid_paise: 0 }))).toBe('Waive ₹4.00');
  });
});

describe('describeDue', () => {
  it('describes a pending charge, including what is still owed', () => {
    expect(describeDue(due())).toEqual({
      title: 'Door left open · MLK-2610-00004363',
      status: 'pending',
      amountLine: 'Total ₹1.34 · Paid ₹0.00 · Remaining ₹1.34',
      lines: [`Raised ${formatDate(RAISED)}`],
    });
  });

  it('describes a cleared charge with its payments and no remaining amount', () => {
    const result = describeDue(
      due({
        status: 'cleared',
        amount_paid_paise: 134,
        cleared_at: CLEARED,
        payments: [{ id: 'p1', amount_paise: 134, payment_method: 'razorpay', created_at: CLEARED }],
      }),
    );
    expect(result.amountLine).toBe('Total ₹1.34 · Paid ₹1.34');
    expect(result.lines).toEqual([
      `Raised ${formatDate(RAISED)}`,
      `Cleared ${formatDate(CLEARED)}`,
      `Paid ₹1.34 by razorpay on ${formatDate(CLEARED)}`,
    ]);
  });

  it('says who waived a charge and why', () => {
    const result = describeDue(
      due({ status: 'waived', waive: { waived_paise: 134, reason: 'Door sensor fault', admin_name: 'Saif' } }),
    );
    expect(result.amountLine).toBe('Total ₹1.34 · Paid ₹0.00');
    expect(result.lines).toEqual([`Raised ${formatDate(RAISED)}`, 'Waived by Saif: “Door sensor fault”']);
  });
});

describe('checkWaiveReason', () => {
  it('stays quiet while nothing is typed', () => {
    expect(checkWaiveReason('')).toEqual({ ok: false, error: null });
    expect(checkWaiveReason('   ')).toEqual({ ok: false, error: null });
  });

  it('asks for at least 3 characters', () => {
    expect(checkWaiveReason('ab')).toEqual({ ok: false, error: 'Add a reason of at least 3 characters.' });
  });

  it('accepts a good reason, trimmed', () => {
    expect(checkWaiveReason('  Sensor fault  ')).toEqual({ ok: true, reason: 'Sensor fault' });
  });

  it('accepts exactly 500 characters and refuses 501', () => {
    expect(checkWaiveReason('a'.repeat(500))).toMatchObject({ ok: true });
    expect(checkWaiveReason('a'.repeat(501))).toEqual({
      ok: false,
      error: 'Keep the reason to 500 characters or fewer.',
    });
  });
});

describe('duesSummary', () => {
  it('shows what is pending, in amber', () => {
    const data: UserDuesData = { dues: [due()], pending_total_paise: 5000 };
    expect(duesSummary(data)).toEqual({ text: '₹50.00 pending', tone: 'warning' });
  });

  it('says nothing is pending, in green', () => {
    const data: UserDuesData = { dues: [], pending_total_paise: 0 };
    expect(duesSummary(data)).toEqual({ text: 'Nothing pending', tone: 'success' });
  });
});
