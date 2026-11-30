'use client';

import { useState } from 'react';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/use-can';
import { UserCreditSection } from '../../users/components/UserCreditSection';
import { DeductWalletDialog } from './DeductWalletDialog';

interface WalletActionsTabProps {
  userId: string;
  /** False when the customer has no wallet yet: there is nothing to add to or take from. */
  hasWallet: boolean;
  userName: string;
  userPhone: string;
  balancePaise: number;
  isLocked: boolean;
  /** Called when the Deduct dialog opens, so the sheet can clear an old success message. */
  onDeductOpen: () => void;
  /** Called after credit was added, so the sheet can reload the balance and the list. */
  onCredited: () => void;
  /** Called after money was deducted, with the success message to show. */
  onDeducted: (message: string) => Promise<void>;
}

// The Actions tab: add credit to the wallet, or deduct from it.
export function WalletActionsTab({
  userId,
  hasWallet,
  userName,
  userPhone,
  balancePaise,
  isLocked,
  onDeductOpen,
  onCredited,
  onDeducted,
}: WalletActionsTabProps) {
  const [showDeduct, setShowDeduct] = useState(false);
  const canAdjust = useCan('wallet.adjust');

  if (!hasWallet) {
    return (
      <p className="text-sm text-muted-foreground">
        This customer has no wallet yet, so there is nothing to add to or deduct from. A wallet is created the first time they top up or open their wallet in the app.
      </p>
    );
  }

  if (!canAdjust) {
    return <p className="text-sm text-muted-foreground">Your role can view this wallet but not add to it or deduct from it.</p>;
  }

  return (
    <div className="space-y-4">
      <UserCreditSection userId={userId} onCredited={onCredited} />

      <SectionCard title="Deduct from wallet">
        <p className="text-sm text-muted-foreground">
          Take money out of this wallet, for example to correct a credit given by mistake. You will review the amount and the reason before anything is deducted.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-3"
          onClick={() => {
            onDeductOpen();
            setShowDeduct(true);
          }}
        >
          Deduct from wallet
        </Button>
      </SectionCard>

      {showDeduct ? (
        <DeductWalletDialog
          userId={userId}
          userName={userName}
          userPhone={userPhone}
          balancePaise={balancePaise}
          isLocked={isLocked}
          onClose={() => setShowDeduct(false)}
          onDeducted={onDeducted}
        />
      ) : null}
    </div>
  );
}
