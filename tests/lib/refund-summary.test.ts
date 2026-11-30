import { describe, expect, it } from 'vitest';
import {
  buildRefundStats,
  failedListNotice,
  parseRefundSummary,
} from '../../features/refunds/lib/refund-summary';

const ZERO = { count: 0, totalPaise: 0 };

describe('parseRefundSummary', () => {
  it('returns zeros for missing or unusable input', () => {
    for (const bad of [undefined, null, 'text', 42, [], {}]) {
      const parsed = parseRefundSummary(bad);
      expect(parsed.pending).toEqual(ZERO);
      expect(parsed.processed).toEqual(ZERO);
      expect(parsed.failed).toEqual(ZERO);
      expect(parsed.totalCount).toBe(0);
      expect(parsed.totalPaise).toBe(0);
    }
  });

  it('turns the text money totals from the database into numbers', () => {
    const parsed = parseRefundSummary({ pending: { count: 2, total_paise: '25000' } });
    expect(parsed.pending).toEqual({ count: 2, totalPaise: 25000 });
  });

  it('also accepts numbers', () => {
    const parsed = parseRefundSummary({ failed: { count: 1, total_paise: 5000 } });
    expect(parsed.failed).toEqual({ count: 1, totalPaise: 5000 });
  });

  it('treats null, negative, fractional, garbage and unsafe-huge totals as zero', () => {
    for (const bad of [null, undefined, -5, '-5', 12.5, '12.5', 'abc', '99999999999999999999', Number.NaN]) {
      const parsed = parseRefundSummary({ processed: { count: 3, total_paise: bad } });
      expect(parsed.processed).toEqual({ count: 3, totalPaise: 0 });
    }
  });

  it('treats an unusable count as zero', () => {
    expect(parseRefundSummary({ pending: { count: 'x', total_paise: '100' } }).pending).toEqual({ count: 0, totalPaise: 100 });
  });

  it('accepts a count that arrives as whole-number text', () => {
    expect(parseRefundSummary({ pending: { count: '4', total_paise: '100' } }).pending.count).toBe(4);
  });

  it('ignores an entry that is not an object', () => {
    expect(parseRefundSummary({ pending: 'oops' }).pending).toEqual(ZERO);
  });

  it('leaves a status that is missing at zero', () => {
    const parsed = parseRefundSummary({ pending: { count: 1, total_paise: '100' } });
    expect(parsed.processed).toEqual(ZERO);
    expect(parsed.failed).toEqual(ZERO);
  });

  it('counts an unknown status in the overall totals only', () => {
    const parsed = parseRefundSummary({
      pending: { count: 1, total_paise: '100' },
      weird: { count: 2, total_paise: '50' },
    });
    expect(parsed.pending).toEqual({ count: 1, totalPaise: 100 });
    expect(parsed.totalCount).toBe(3);
    expect(parsed.totalPaise).toBe(150);
  });
});

describe('failedListNotice', () => {
  it('says how many are shown when the backend list is capped', () => {
    expect(failedListNotice(20, 57)).toBe('Showing the latest 20 of 57 failed refunds');
    expect(failedListNotice(20, 21)).toBe('Showing the latest 20 of 21 failed refunds');
  });

  it('says nothing when everything is shown', () => {
    expect(failedListNotice(20, 20)).toBeNull();
    expect(failedListNotice(3, 3)).toBeNull();
  });

  it('says nothing when the list is empty or the total is smaller', () => {
    expect(failedListNotice(0, 0)).toBeNull();
    expect(failedListNotice(5, 2)).toBeNull();
  });
});

describe('buildRefundStats', () => {
  const parsed = parseRefundSummary({
    pending: { count: 2, total_paise: '25000' },
    processed: { count: 10, total_paise: '1000000' },
    failed: { count: 1, total_paise: '5000' },
  });
  const stats = buildRefundStats(parsed);

  it('returns four cells in a fixed order', () => {
    expect(stats.map((stat) => stat.key)).toEqual(['pending', 'processed', 'failed', 'all']);
    expect(stats.map((stat) => stat.label)).toEqual(['Pending', 'Processed', 'Failed', 'All refunds']);
  });

  it('shows each count as the big number', () => {
    expect(stats.map((stat) => stat.value)).toEqual(['2', '10', '1', '13']);
  });

  it('puts the rupee amount in the caption', () => {
    expect(stats[0]?.caption).toBe('₹250.00 waiting for Razorpay');
    expect(stats[1]?.caption).toBe('₹10,000.00 processed. Bank refunds can take 5\u20137 working days to arrive.');
    expect(stats[2]?.caption).toBe('₹50.00 not returned, needs attention');
    expect(stats[3]?.caption).toBe('₹10,300.00 across all refunds');
  });

  it('uses warning, success and danger tones for the three statuses', () => {
    expect(stats.map((stat) => stat.tone)).toEqual(['warning', 'success', 'danger', 'neutral']);
  });

  it('goes calm when nothing needs attention', () => {
    const calm = buildRefundStats(parseRefundSummary({}));
    expect(calm[0]?.caption).toBe('Nothing waiting');
    expect(calm[1]?.caption).toBe('None yet');
    expect(calm[2]?.caption).toBe('No failed refunds');
    expect(calm[2]?.tone).toBe('neutral');
    expect(calm[0]?.tone).toBe('neutral');
  });
});
