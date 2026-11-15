'use client';

import { RefreshCw, RotateCcw } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import ErrorBanner from '@/components/shared/ErrorBanner';
import IconTile from '@/components/shared/IconTile';
import ToneTag from '@/components/shared/ToneTag';
import type { Tone } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlTab } from '@/hooks/useUrlTab';
import { formatRupees } from '@/utils/formatters';
import { readChoice } from '@/utils/url-state';
import { userDisplayName } from '../../users/lib/user-display';
import { useRefundDetail } from '../hooks/useRefundDetail';
import { REFUND_TABS } from '../lib/refund-display';
import { refundStatusLabel, refundStatusTone } from '../lib/refund-status';
import { CheckRefundControl } from './CheckRefundControl';
import { RefundDetailsTab } from './RefundDetailsTab';
import { RefundSummaryPanel } from './RefundSummaryPanel';
import { RefundTimelineTab } from './RefundTimelineTab';
import { RefundToWalletControl } from './RefundToWalletControl';

interface RefundDetailSheetProps {
  refundId: string;
  onClose: () => void;
}

const TAB_TRIGGER_CLASS = 'flex-none px-3';

// The refund detail: a wide slide-over with the amount and who it belongs to on the left, and Details and Timeline tabs on the right.
// Mounted with key={refundId} by the page.
export function RefundDetailSheet({ refundId, onClose }: RefundDetailSheetProps) {
  const { detail, loading, error, loadedAt, reload } = useRefundDetail(refundId);
  const [tab, setTab] = useUrlTab(REFUND_TABS, 'details');
  // "Overdue" is judged against the moment the refund was loaded.
  const now = loadedAt;
  const tone: Tone = detail ? refundStatusTone(detail.status) : 'neutral';

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      leading={<IconTile icon={RotateCcw} tone={tone} size={44} />}
      title={detail ? `Refund of ${formatRupees(detail.amount_paise)}` : 'Refund'}
      subtitle={detail ? userDisplayName(detail.user_name) : 'Status, timeline and Razorpay details'}
      headerExtra={
        detail ? (
          <div className="flex flex-wrap items-center gap-2">
            <ToneTag tone={tone}>{refundStatusLabel(detail.status, detail.method)}</ToneTag>
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => void reload()} disabled={loading} aria-label="Refresh refund details">
              <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : undefined} />
              Refresh
            </Button>
          </div>
        ) : undefined
      }
    >
      {error && !detail ? (
        <div className="p-5">
          <ErrorBanner message={error} />
        </div>
      ) : !detail ? (
        <div className="space-y-4 p-5" aria-busy={loading}>
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
          <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
            <RefundSummaryPanel detail={detail} now={now} />
          </aside>
          <div className="flex min-h-0 flex-col lg:overflow-hidden">
            {error ? (
              <div className="px-5 pt-5">
                <ErrorBanner message={error} />
              </div>
            ) : null}
            <Tabs value={tab} onValueChange={(value) => setTab(readChoice(value, REFUND_TABS, 'details'))} className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="sticky top-0 z-10 bg-popover px-5 pt-5 lg:static">
                <TabsList variant="line" className="w-full justify-start border-b border-border">
                  <TabsTrigger value="details" className={TAB_TRIGGER_CLASS}>
                    Details
                  </TabsTrigger>
                  <TabsTrigger value="timeline" className={TAB_TRIGGER_CLASS}>
                    Timeline
                  </TabsTrigger>
                </TabsList>
              </div>
              <div className="px-5 pb-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <TabsContent value="details" className="space-y-4 pt-4">
                  <CheckRefundControl refundId={detail.id} status={detail.status} method={detail.method} onChecked={reload} framed />
                  <RefundToWalletControl refundId={detail.id} status={detail.status} method={detail.method} amountPaise={Number(detail.amount_paise)} replacedByRefundId={detail.replaced_by_refund_id} onDone={reload} framed />
                  <RefundDetailsTab detail={detail} now={now} />
                </TabsContent>
                <TabsContent value="timeline" className="pt-4">
                  <RefundTimelineTab detail={detail} now={now} />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      )}
    </SlideOver>
  );
}
