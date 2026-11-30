import { describe, expect, it } from 'vitest';
import { PAYMENT_STATUSES } from '../../utils/constants';

describe('PAYMENT_STATUSES', () => {
  it('matches the statuses the database allows, in the order a payment moves through them', () => {
    expect([...PAYMENT_STATUSES]).toEqual(['created', 'authorized', 'captured', 'failed', 'refunded']);
  });
});
