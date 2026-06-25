export interface WalletData {
  wallet: {
    id: string;
    balance_paise: number;
    is_locked: boolean;
    locked_reason: string | null;
    user_name: string;
    user_phone: string;
  };
  transactions: {
    id: string;
    type: string;
    amount_paise: number;
    balance_after_paise: number;
    description: string;
    created_at: string;
  }[];
  total: number;
}
