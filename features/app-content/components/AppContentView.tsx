'use client';

import { useState } from 'react';
import PageHeader from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useAppContent } from '../hooks/useAppContent';
import { APP_CONTENT_TABS, DEFAULT_APP_CONTENT_TAB, type AppContentTabId } from '../lib/app-content-tabs';
import { CONTACT_GROUPS, LEGAL_GROUPS } from '../lib/settings-form';
import { FaqSection } from './FaqSection';
import { SettingsForm } from './SettingsForm';
import { VersionControlCard } from './VersionControlCard';

export function AppContentView() {
  const { faqs, settings, versionPolicy, loading, error, saveSettings, saveVersionPolicy, createFaq, updateFaq, deleteFaq, moveFaq, refresh } = useAppContent();
  const [tab, setTab] = useState<AppContentTabId>(DEFAULT_APP_CONTENT_TAB);

  return (
    <div className="max-w-[1100px] p-8">
      <PageHeader title="App Content" description="Controls what the mobile app shows. Changes appear in the app on its next refresh." />

      {error ? (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
            Try again
          </Button>
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <>
          <div role="tablist" aria-label="App content sections" className="mb-5 flex gap-1 border-b border-border">
            {APP_CONTENT_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={'tabbtn-' + t.id}
                aria-selected={tab === t.id}
                aria-controls={'tab-' + t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  '-mb-px border-b-2 px-4 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  tab === t.id ? 'border-primary font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div role="tabpanel" id="tab-contact" aria-labelledby="tabbtn-contact" hidden={tab !== 'contact'}>
            {settings ? <SettingsForm settings={settings} groups={CONTACT_GROUPS} saveLabel="Save contact and links" onSave={saveSettings} /> : null}
          </div>
          <div role="tabpanel" id="tab-legal" aria-labelledby="tabbtn-legal" hidden={tab !== 'legal'}>
            {settings ? <SettingsForm settings={settings} groups={LEGAL_GROUPS} saveLabel="Save legal links" onSave={saveSettings} /> : null}
          </div>
          <div role="tabpanel" id="tab-version" aria-labelledby="tabbtn-version" hidden={tab !== 'version'}>
            {versionPolicy ? <VersionControlCard policy={versionPolicy} onSave={saveVersionPolicy} /> : null}
          </div>
          <div role="tabpanel" id="tab-faq" aria-labelledby="tabbtn-faq" hidden={tab !== 'faq'}>
            <FaqSection faqs={faqs} onCreate={createFaq} onUpdate={updateFaq} onDelete={deleteFaq} onMove={moveFaq} />
          </div>
        </>
      )}
    </div>
  );
}
