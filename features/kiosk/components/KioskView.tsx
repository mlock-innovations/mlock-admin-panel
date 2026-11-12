'use client';

import { useState } from 'react';
import { Phone, Sparkles, Timer } from 'lucide-react';
import PageContainer from '@/components/layout/PageContainer';
import PageHeader from '@/components/layout/PageHeader';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SaveBar } from '@/features/app-content/components/SaveBar';
import { useCan } from '@/lib/use-can';
import { kioskDirty, parseKioskDraft, toKioskDraft, trimKioskDraft, type KioskDraft } from '../lib/kiosk-form';
import { idleStyleCaption } from '../lib/kiosk-captions';
import { helpNumberPreview } from '../lib/kiosk-preview';
import { formatDuration, type IdleTimes } from '../lib/kiosk-timeline';
import { useKioskSettings } from '../hooks/useKioskSettings';
import type { KioskIdleMode } from '../types/kiosk.types';
import { IdleTimeline } from './IdleTimeline';
import { KioskPreview, type PreviewScreen } from './KioskPreview';
import { KioskDevicesPanel } from './KioskDevicesPanel';
import { KioskRestartPanel } from './KioskRestartPanel';
import { KioskSettingsForm } from './KioskSettingsForm';

const IDLE_STYLE_NAMES: Record<KioskIdleMode, string> = {
  animation: 'Locker animation',
  logo: 'MLock logo',
  messages: 'Your messages',
  video: 'Video',
};

export function KioskView() {
  const { settings, video, loading, error, save, refresh } = useKioskSettings();
  const canChange = useCan('app-content.change');
  const [draft, setDraft] = useState<Partial<KioskDraft>>({});
  const [screen, setScreen] = useState<PreviewScreen>('home');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const form: KioskDraft | null = settings ? { ...toKioskDraft(settings), ...draft } : null;
  const parsed = form ? parseKioskDraft(trimKioskDraft(form), { hasVideo: video !== null }) : null;
  const dirty = settings && form ? kioskDirty(form, settings) : false;

  // While the form is not valid yet, the preview and timeline keep using the saved times.
  const times: IdleTimes =
    parsed && parsed.ok
      ? { homeSeconds: parsed.value.idleStartSeconds, quietSeconds: parsed.value.quietIdleSeconds, helpSeconds: parsed.value.helpIdleSeconds }
      : {
          homeSeconds: settings?.idleStartSeconds ?? 0,
          quietSeconds: settings?.quietIdleSeconds ?? 0,
          helpSeconds: settings?.helpIdleSeconds ?? 0,
        };

  function change(patch: Partial<KioskDraft>) {
    setDraft((d) => ({ ...d, ...patch }));
    setSaved(false);
    setSaveError('');
  }

  function discard() {
    setDraft({});
    setSaved(false);
    setSaveError('');
  }

  async function onSave() {
    if (!parsed) return;
    if (!parsed.ok) {
      setSaveError(parsed.problem);
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await save(parsed.value);
      setDraft({});
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  let stats: StatItem[] = [];
  if (settings && form) {
    const help = helpNumberPreview(settings.supportPhone);
    const messageCount = settings.idleMessages.length;
    stats = [
      {
        key: 'support',
        label: 'Support number',
        value: help.kind === 'custom' ? help.number : 'Built-in',
        caption: help.kind === 'custom' ? 'Shown on the Help screen' : "Each kiosk's own number is shown",
        icon: Phone,
        tone: help.kind === 'custom' ? 'success' : 'neutral',
      },
      {
        key: 'style',
        label: 'Idle screen shows',
        value: IDLE_STYLE_NAMES[settings.idleMode],
        caption: idleStyleCaption(settings.idleMode, messageCount, video),
        icon: Sparkles,
        tone: 'info',
      },
      {
        key: 'idle',
        label: 'Idle screen starts after',
        value: formatDuration(settings.idleStartSeconds),
        caption: `Mobile number and PIN ${formatDuration(settings.quietIdleSeconds)}, Help ${formatDuration(settings.helpIdleSeconds)}`,
        icon: Timer,
        tone: 'info',
      },
    ];
  }

  return (
    <PageContainer>
      <PageHeader title="Kiosk" description="Controls what the kiosk screens show and when they rest. Kiosks pick up changes within about a minute." />

      {error ? (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
            Try again
          </Button>
        </div>
      ) : null}

      {loading ? (
        <Skeleton className="h-96 w-full" />
      ) : settings && form ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_520px]">
          <div className="space-y-4">
            <StatStrip items={stats} columns={3} />
            <KioskSettingsForm form={form} canChange={canChange} onChange={change} video={video} onVideoChanged={() => refresh(false)} />
            <IdleTimeline times={times} />
            <SaveBar canChange={canChange} dirty={dirty} saving={saving} saved={saved} error={saveError} saveLabel="Save kiosk settings" onSave={() => void onSave()} onDiscard={discard} />
            <KioskRestartPanel />
            <KioskDevicesPanel />
          </div>
          <div className="lg:sticky lg:top-6 lg:self-start">
            <KioskPreview phone={form.supportPhone} times={times} idleMode={form.idleMode} idleMessages={form.idleMessages} videoUrl={video?.url ?? null} videoFullScreen={form.idleVideoFullScreen} showQr={form.idleShowQr} screen={screen} onScreenChange={setScreen} />
          </div>
        </div>
      ) : null}
    </PageContainer>
  );
}
