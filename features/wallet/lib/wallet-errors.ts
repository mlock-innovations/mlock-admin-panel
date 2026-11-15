// A customer who has never opened their wallet or topped up has no wallet yet; the backend creates one
// on the first of those. The server answers "not found", which is a normal state, not a failure.
export class WalletNotFoundError extends Error {
  constructor() {
    super('This customer does not have a wallet yet.');
    this.name = 'WalletNotFoundError';
  }
}

export function isWalletNotFound(error: unknown): error is WalletNotFoundError {
  return error instanceof WalletNotFoundError;
}
