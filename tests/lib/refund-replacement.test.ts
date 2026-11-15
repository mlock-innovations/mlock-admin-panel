import { describe, expect, it } from 'vitest';
import { alertHandledText, replacedByLabel, replacedNote, replacementAmountText } from '../../features/refunds/lib/refund-replacement';

describe('replacementAmountText', () => {
  it('shows paise as rupees, from a number or a numeric string', () => {
    expect(replacementAmountText(300)).toBe('\u20b93.00');
    expect(replacementAmountText('300')).toBe('\u20b93.00');
  });

  it('falls back to plain words when the amount is missing or not a number', () => {
    expect(replacementAmountText(null)).toBe('the same amount');
    expect(replacementAmountText(undefined)).toBe('the same amount');
    expect(replacementAmountText(0)).toBe('the same amount');
    expect(replacementAmountText('abc')).toBe('the same amount');
  });
});

describe('replacement sentences', () => {
  it('replacedNote says the refund failed and the customer was paid into the wallet', () => {
    const note = replacedNote(300);
    expect(note).toContain('failed at Razorpay');
    expect(note).toContain('\u20b93.00');
    expect(note).toContain('wallet');
  });

  it('alertHandledText tells the admin nothing more is needed', () => {
    const text = alertHandledText(300);
    expect(text.startsWith('Handled')).toBe(true);
    expect(text).toContain('\u20b93.00');
    expect(text).toContain('nothing more');
  });

  it('replacedByLabel names the wallet refund', () => {
    expect(replacedByLabel(300)).toBe('Wallet refund of \u20b93.00');
  });
});
