import { describe, expect, it } from 'vitest';
import { refundAttention } from '../../features/refunds/lib/refund-attention';
import { buildRefundStats, failedNeedingAttention, parseRefundSummary } from '../../features/refunds/lib/refund-summary';

const failed = (count: number, paise: string) => ({ failed: { count, total_paise: paise } });
const failedCard = (totals: ReturnType<typeof parseRefundSummary>) => buildRefundStats(totals).find((stat) => stat.key === 'failed');

describe('parseRefundSummary with replaced failed refunds', () => {
  it('reads how many failed refunds were already replaced', () => {
    const parsed = parseRefundSummary(failed(2, '600'), { count: 1, total_paise: '300' });
    expect(parsed.failedReplaced).toEqual({ count: 1, totalPaise: 300 });
    expect(parsed.failed).toEqual({ count: 2, totalPaise: 600 });
  });

  it('is zero when the number is missing or unusable', () => {
    for (const bad of [undefined, null, 'x', [], 42]) {
      expect(parseRefundSummary(failed(1, '300'), bad).failedReplaced).toEqual({ count: 0, totalPaise: 0 });
    }
  });

  it('does not add the replaced numbers to the overall totals', () => {
    const parsed = parseRefundSummary(failed(1, '300'), { count: 1, total_paise: '300' });
    expect(parsed.totalCount).toBe(1);
    expect(parsed.totalPaise).toBe(300);
  });
});

describe('failedNeedingAttention', () => {
  it('is the failed refunds minus the replaced ones', () => {
    const totals = parseRefundSummary(failed(3, '900'), { count: 1, total_paise: '300' });
    expect(failedNeedingAttention(totals)).toEqual({ count: 2, totalPaise: 600 });
  });

  it('is the whole failed total when nothing was replaced', () => {
    expect(failedNeedingAttention(parseRefundSummary(failed(3, '900')))).toEqual({ count: 3, totalPaise: 900 });
  });

  it('never goes below zero', () => {
    const totals = parseRefundSummary(failed(1, '300'), { count: 5, total_paise: '9000' });
    expect(failedNeedingAttention(totals)).toEqual({ count: 0, totalPaise: 0 });
  });
});

describe('refundAttention with replaced failed refunds', () => {
  it('is null when every failed refund was replaced', () => {
    expect(refundAttention(parseRefundSummary(failed(1, '300'), { count: 1, total_paise: '300' }))).toBeNull();
  });

  it('counts only the failed refunds nobody has handled', () => {
    const attention = refundAttention(parseRefundSummary(failed(3, '900'), { count: 1, total_paise: '300' }));
    expect(attention?.title).toBe('2 failed refunds need attention');
    expect(attention?.description).toContain('\u20b96.00');
  });

  it('no longer says that retrying is not available', () => {
    const attention = refundAttention(parseRefundSummary(failed(1, '300')));
    expect(attention?.description).not.toContain('not available yet');
    expect(attention?.description).toContain('wallet');
  });
});

describe('buildRefundStats failed card with replaced failed refunds', () => {
  it('says all are handled and is not red when every failed refund was replaced', () => {
    const card = failedCard(parseRefundSummary(failed(1, '300'), { count: 1, total_paise: '300' }));
    expect(card?.value).toBe('1');
    expect(card?.caption).toBe('All handled by wallet refunds');
    expect(card?.tone).toBe('neutral');
  });

  it('stays red and mentions the handled ones when some still need attention', () => {
    const card = failedCard(parseRefundSummary(failed(3, '900'), { count: 1, total_paise: '300' }));
    expect(card?.tone).toBe('danger');
    expect(card?.caption).toContain('\u20b96.00 not returned, needs attention');
    expect(card?.caption).toContain('1 already handled by wallet refunds');
  });

  it('is unchanged when nothing was replaced', () => {
    const card = failedCard(parseRefundSummary(failed(1, '300')));
    expect(card?.caption).toBe('\u20b93.00 not returned, needs attention');
    expect(card?.tone).toBe('danger');
  });
});
