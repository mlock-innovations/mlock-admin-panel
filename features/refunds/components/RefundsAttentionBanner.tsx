'use client';

import { AlertTriangle } from 'lucide-react';
import IconTile from '@/components/shared/IconTile';
import { TONE_SOFT_BG } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import type { RefundAttention } from '../lib/refund-attention';

interface RefundsAttentionBannerProps {
  attention: RefundAttention | null;
  /** True while the list is already filtered to failed refunds, so the button is not needed. */
  showingFailed: boolean;
  onShowFailed: () => void;
}

// Appears above the list while at least one refund has failed.
export function RefundsAttentionBanner({ attention, showingFailed, onShowFailed }: RefundsAttentionBannerProps) {
  if (!attention) return null;
  return (
    <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border p-4" style={{ background: TONE_SOFT_BG[attention.tone] }}>
      <IconTile icon={AlertTriangle} tone={attention.tone} size={36} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{attention.title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{attention.description}</p>
      </div>
      {showingFailed ? null : (
        <Button type="button" variant="outline" size="sm" onClick={onShowFailed}>
          Show failed refunds
        </Button>
      )}
    </div>
  );
}
