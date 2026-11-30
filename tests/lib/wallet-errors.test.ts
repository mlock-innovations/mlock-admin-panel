import { describe, expect, it } from 'vitest';
import { WalletNotFoundError, isWalletNotFound } from '../../features/wallet/lib/wallet-errors';

describe('WalletNotFoundError', () => {
  it('is an Error with a plain-language message', () => {
    const error = new WalletNotFoundError();
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('This customer does not have a wallet yet.');
    expect(error.name).toBe('WalletNotFoundError');
  });
});

describe('isWalletNotFound', () => {
  it('is true for a WalletNotFoundError', () => {
    expect(isWalletNotFound(new WalletNotFoundError())).toBe(true);
  });

  it('is false for any other error', () => {
    expect(isWalletNotFound(new Error('Wallet not found'))).toBe(false);
  });

  it('is false for values that are not errors', () => {
    expect(isWalletNotFound('Wallet not found')).toBe(false);
    expect(isWalletNotFound(null)).toBe(false);
    expect(isWalletNotFound(undefined)).toBe(false);
  });
});
