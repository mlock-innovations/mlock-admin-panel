'use client';

import { Button } from '@/components/ui/button';

interface SaveBarProps {
  canChange: boolean;
  dirty: boolean;
  saving: boolean;
  saved: boolean;
  error: string;
  saveLabel: string;
  onSave: () => void;
  onDiscard: () => void;
}

// The bar at the bottom of a settings tab. It says whether there is anything to save, and offers Discard and Save.
export function SaveBar({ canChange, dirty, saving, saved, error, saveLabel, onSave, onDiscard }: SaveBarProps) {
  if (!canChange) {
    return <p className="text-sm text-muted-foreground">Your role can view these settings but not change them.</p>;
  }
  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
      <div className="min-w-0 text-sm" aria-live="polite">
        {error ? (
          <span role="alert" className="text-destructive">
            {error}
          </span>
        ) : dirty ? (
          <span className="font-medium text-foreground">Unsaved changes</span>
        ) : saved ? (
          <span className="text-muted-foreground">Saved</span>
        ) : (
          <span className="text-muted-foreground">No changes</span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onDiscard} disabled={!dirty || saving}>
          Discard
        </Button>
        <Button type="button" size="sm" onClick={onSave} disabled={!dirty || saving}>
          {saving ? 'Saving…' : saveLabel}
        </Button>
      </div>
    </div>
  );
}
