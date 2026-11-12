import { describe, expect, it } from 'vitest';
import { refundAttention } from '../../features/refunds/lib/refund-attention';
import { parseRefundSummary } from '../../features/refunds/lib/refund-summary';

describe('refundAttention', () => {
  it('is null when nothing has failed', () => {
    expect(refundAttention(parseRefundSummary({}))).toBeNull();
    expect(
      refundAttention(parseRefundSummary({ pending: { count: 4, total_paise: '1000' }, processed: { count: 9, total_paise: '9000' } })),
    ).toBeNull();
  });

  it('describes one failed refund in the singular', () => {
    const attention = refundAttention(parseRefundSummary({ failed: { count: 1, total_paise: '5000' } }));
    expect(attention?.tone).toBe('danger');
    expect(attention?.title).toBe('1 failed refund needs attention');
    expect(attention?.description).toBe(
      '₹50.00 has not reached customers. Open the refund to pay the customer into their wallet instead, or check it in the Razorpay dashboard.',
    );
  });

  it('describes several failed refunds in the plural', () => {
    const attention = refundAttention(parseRefundSummary({ failed: { count: 3, total_paise: '15000' } }));
    expect(attention?.title).toBe('3 failed refunds need attention');
    expect(attention?.description).toContain('₹150.00');
  });
});
