'use client';

import { useMemo, useState } from 'react';
import PageContainer from '@/components/layout/PageContainer';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SegmentedControl from '@/components/shared/SegmentedControl';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useStations } from '@/features/stations/hooks/useStations';
import { exportHref } from '../api/report.api';
import { useBreakdowns } from '../hooks/useBreakdowns';
import { useGrid } from '../hooks/useGrid';
import { useMonthly } from '../hooks/useMonthly';
import { useRevenueReport } from '../hooks/useRevenueReport';
import { TAB_OPTIONS, WHEN_DIMENSIONS, exportDimension, type RevenueTab } from '../lib/report-tabs';
import Glossary from './Glossary';
import OverviewTab from './OverviewTab';
import ReportFilterBar from './ReportFilterBar';
import WhenTab from './WhenTab';

// The Revenue page: a section switch, then one filter row that controls everything below it.
export function RevenueView() {
  const [tab, setTab] = useState<RevenueTab>('overview');
  const { filters, problem, summary, loading, refreshing, error, applyPreset, update, retry } = useRevenueReport();
  const when = useBreakdowns(filters, problem, WHEN_DIMENSIONS, tab === 'when');
  const monthly = useMonthly(filters, problem, tab === 'when');
  const grid = useGrid(filters, problem, tab === 'when');
  const { stations } = useStations();
  const stationOptions = useMemo(
    () => stations.map((station) => ({ id: station.id, name: station.name })).sort((a, b) => a.name.localeCompare(b.name)),
    [stations],
  );
  const whenError = when.error || monthly.error || grid.error;

  return (
    <PageContainer>
      <h1 className="sr-only">Revenue</h1>

      <div className="space-y-5">
        <SegmentedControl value={tab} onChange={setTab} options={TAB_OPTIONS} ariaLabel="Revenue section" />

        <ReportFilterBar
          filters={filters}
          stations={stationOptions}
          problem={problem}
          exportHref={problem ? null : exportHref(filters, exportDimension(tab))}
          onPreset={applyPreset}
          onChange={update}
        />

        {tab === 'overview' ? (
          <>
            {error ? (
              <div className="space-y-2">
                <ErrorBanner message={error} />
                <Button type="button" variant="outline" size="sm" onClick={() => void retry()}>
                  Try again
                </Button>
              </div>
            ) : null}

            {loading && !summary ? (
              <div className="space-y-4">
                <Skeleton className="h-40 w-full rounded-2xl" />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {[0, 1, 2, 3, 4, 5].map((tile) => (
                    <Skeleton key={tile} className="h-32 rounded-2xl" />
                  ))}
                </div>
                <Skeleton className="h-96 w-full rounded-2xl" />
              </div>
            ) : summary ? (
              <div className={refreshing ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={refreshing}>
                <OverviewTab summary={summary} />
              </div>
            ) : null}
          </>
        ) : (
          <>
            {whenError ? (
              <div className="space-y-2">
                <ErrorBanner message={whenError} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void when.retry();
                    void monthly.retry();
                    void grid.retry();
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : null}

            {when.data ? (
              <div className={when.refreshing ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={when.refreshing}>
                <WhenTab
                  hourRows={when.data.get('hour') ?? []}
                  weekdayRows={when.data.get('weekday') ?? []}
                  gridRows={when.data.get('weekday_hour') ?? []}
                  monthRows={monthly.rows}
                  dayHourRows={grid.rows}
                  from={filters.from}
                  to={filters.to}
                  hourFrom={filters.hourFrom}
                  hourTo={filters.hourTo}
                />
              </div>
            ) : when.loading && !problem ? (
              <div className="space-y-4">
                <Skeleton className="h-32 w-full rounded-2xl" />
                <Skeleton className="h-96 w-full rounded-2xl" />
                <Skeleton className="h-72 w-full rounded-2xl" />
              </div>
            ) : null}
          </>
        )}

        <Glossary />
      </div>
    </PageContainer>
  );
}
