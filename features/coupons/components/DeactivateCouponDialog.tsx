import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Coupon } from '../types/coupon.types';

interface DeactivateCouponDialogProps {
  coupon: Coupon | null;
  deactivating: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeactivateCouponDialog({ coupon, deactivating, error, onCancel, onConfirm }: DeactivateCouponDialogProps) {
  return (
    <Dialog
      open={coupon !== null}
      onOpenChange={(next) => {
        if (!next && !deactivating) onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deactivate this coupon?</DialogTitle>
          <DialogDescription>
            {coupon?.code ?? ''} will stop working for new bookings. There is no way to switch it back on from this page.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={deactivating}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm} disabled={deactivating}>
            {deactivating ? 'Deactivating…' : 'Deactivate coupon'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
