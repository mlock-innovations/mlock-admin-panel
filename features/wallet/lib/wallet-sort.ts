// The ways the Wallet list can be ordered. The values are the sort names the backend accepts.
export interface WalletSortOption {
  value: string;
  label: string;
}

export const WALLET_SORT_OPTIONS: readonly WalletSortOption[] = [
  { value: 'recent_wallet_activity', label: 'Recent wallet activity' },
  { value: 'newest', label: 'Newest customers' },
];

// The Wallet page opens ordered by who used their wallet most recently.
export const WALLET_DEFAULT_SORT = 'recent_wallet_activity';
