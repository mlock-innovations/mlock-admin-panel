'use client';

import { useMemo, useState } from 'react';
import { Bell } from 'lucide-react';
import DataTable from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUrlSelection } from '@/hooks/useUrlSelection';
import { useNotificationHistory } from '../hooks/useNotificationHistory';
import { useNotificationsSummary } from '../hooks/useNotificationsSummary';
import { BroadcastPanel } from './BroadcastPanel';
import { NotificationDetailSheet } from './NotificationDetailSheet';
import { NotificationsFilterBar } from './NotificationsFilterBar';
import { NotificationsSummaryCards } from './NotificationsSummaryCards';
import { TemplatesPanel } from './TemplatesPanel';
import { buildNotificationColumns } from './notification-columns';
import { prefillFromTemplate, type BroadcastPrefill } from '../lib/broadcast-form';
import type { NotificationTemplate } from '../types/template.types';
import { useCan } from '@/lib/use-can';

type Tab = 'history' | 'templates';

export function NotificationsView() {
  const { notifications, total, loading, error, filters, pagination, applyFilters, refresh } = useNotificationHistory();
  const { summary, loading: summaryLoading, refresh: refreshSummary } = useNotificationsSummary();
  const [tab, setTab] = useState<Tab>('history');
  const { selectedId, select, clear } = useUrlSelection();
  const [broadcastForm, setBroadcastForm] = useState<Partial<BroadcastPrefill> | null>(null);
  const canBroadcast = useCan('broadcast.send');
  const columns = useMemo(() => buildNotificationColumns((notification) => select(notification.id)), [select]);

  function handleClear() {
    pagination.reset();
    filters.clear();
  }

  function handleUseTemplate(template: NotificationTemplate) {
    if (!canBroadcast) return;
    setBroadcastForm(prefillFromTemplate(template));
  }

  // A broadcast adds rows to the history, so reload the list and the cards when its panel closes.
  function handleBroadcastClose() {
    setBroadcastForm(null);
    void refresh();
    void refreshSummary();
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Notifications</h1>

      <Tabs value={tab} onValueChange={(value) => setTab(value === 'templates' ? 'templates' : 'history')} className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList variant="line">
            <TabsTrigger value="history" className="flex-none px-3">
              History
            </TabsTrigger>
            <TabsTrigger value="templates" className="flex-none px-3">
              Templates
            </TabsTrigger>
          </TabsList>
          {canBroadcast ? (
            <Button type="button" onClick={() => setBroadcastForm({})}>
              <Bell aria-hidden="true" />
              Broadcast
            </Button>
          ) : null}
        </div>

        <TabsContent value="history">
          {error ? <ErrorBanner message={error} /> : null}

          <NotificationsSummaryCards summary={summary} loading={summaryLoading} />

          <TableCard>
            <NotificationsFilterBar filters={filters.applied} hasActive={filters.hasActive} onApply={applyFilters} onClear={handleClear} />

            {loading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2, 3, 4, 5].map((row) => (
                  <Skeleton key={row} className="h-12 w-full" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              filters.hasActive ? (
                <EmptyState title="No notifications match" description="Try a different channel, date range or search." />
              ) : (
                <EmptyState title="No notifications yet" description="Push and email notifications you send will appear here." />
              )
            ) : (
              <DataTable
                ariaLabel="Notifications"
                columns={columns}
                rows={notifications}
                rowKey={(notification) => notification.id}
                selectedKey={selectedId}
                onRowClick={(notification) => select(notification.id)}
              />
            )}

            <Pagination
              page={pagination.page + 1}
              pageCount={pagination.totalPages}
              from={pagination.from}
              to={pagination.to}
              total={total}
              onPageChange={(page) => pagination.goToPage(page - 1)}
              itemLabel="notifications"
            />
          </TableCard>
        </TabsContent>

        <TabsContent value="templates">
          <TemplatesPanel onUse={handleUseTemplate} />
        </TabsContent>
      </Tabs>

      {selectedId ? <NotificationDetailSheet notificationId={selectedId} onClose={clear} /> : null}
      {canBroadcast && broadcastForm !== null ? <BroadcastPanel onClose={handleBroadcastClose} initialForm={broadcastForm} /> : null}
    </PageContainer>
  );
}
