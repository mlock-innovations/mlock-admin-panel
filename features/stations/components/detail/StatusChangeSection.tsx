'use client';

import { useState } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { STATION_STATUSES } from '@/utils/constants';
import { requiresConfirmation, statusChangeOptions } from '../../lib/station-status';

interface StatusChangeSectionProps {
  currentStatus: string;
  loading: boolean;
  error: string;
  onChange: (status: string) => void;
}

// Buttons to move the station to another status. Decommissioning asks for a second click first.
export function StatusChangeSection({ currentStatus, loading, error, onChange }: StatusChangeSectionProps) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const options = statusChangeOptions(STATION_STATUSES, currentStatus);

  function choose(status: string) {
    if (requiresConfirmation(status)) setConfirming(status);
    else onChange(status);
  }

  return (
    <SectionCard title="Station status">
      <p className="mb-3 text-sm text-muted-foreground">
        This station is <span className="font-medium text-foreground capitalize">{currentStatus}</span>. Change it to:
      </p>
      {error ? (
        <div className="mb-3">
          <ErrorBanner message={error} />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((status) => (
          <Button key={status} type="button" variant="outline" size="sm" disabled={loading} onClick={() => choose(status)} className="capitalize">
            {loading ? '\u2026' : `Set ${status}`}
          </Button>
        ))}
      </div>

      {confirming ? (
        <div role="alert" className="mt-4 rounded-xl border border-border bg-muted/40 p-3">
          <p className="text-sm text-foreground">
            Set this station to <span className="font-medium capitalize">{confirming}</span>? This is meant for stations that are permanently out of service.
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={loading}
              onClick={() => {
                const status = confirming;
                setConfirming(null);
                onChange(status);
              }}
            >
              Yes, set {confirming}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setConfirming(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </SectionCard>
  );
}
