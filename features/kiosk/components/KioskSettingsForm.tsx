'use client';

import { Plus, X } from 'lucide-react';
import { Field } from '@/components/shared/Field';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  KIOSK_IDLE_MAX_SECONDS,
  KIOSK_IDLE_MIN_SECONDS,
  KIOSK_MESSAGES_MAX_COUNT,
  KIOSK_MESSAGE_MAX_LENGTH,
  appQrOpenUrl,
  type KioskDraft,
} from '../lib/kiosk-form';
import type { KioskIdleMode, KioskIdleVideo } from '../types/kiosk.types';
import { KioskVideoPanel } from './KioskVideoPanel';

interface StyleOption {
  value: KioskIdleMode;
  label: string;
  description: string;
}

const STYLE_OPTIONS: readonly StyleOption[] = [
  { value: 'animation', label: 'Locker animation', description: 'The three steps, one after another.' },
  { value: 'logo', label: 'MLock logo', description: 'The big logo and tagline, standing still.' },
  { value: 'messages', label: 'Your messages', description: 'Up to 5 short lines, one at a time.' },
  { value: 'video', label: 'Video', description: 'Your own MP4, looping without sound.' },
];

const SECONDS_HINT = `From ${KIOSK_IDLE_MIN_SECONDS} to ${KIOSK_IDLE_MAX_SECONDS} seconds.`;

interface KioskSettingsFormProps {
  form: KioskDraft;
  canChange: boolean;
  /** Changes only the fields it is given. */
  onChange: (patch: Partial<KioskDraft>) => void;
  /** The video saved on the server, if there is one. */
  video: KioskIdleVideo | null;
  /** Called after the video is uploaded or removed, so the page loads what is now saved. */
  onVideoChanged: () => Promise<void>;
}

function MessagesEditor({ messages, canChange, onChange }: { messages: string[]; canChange: boolean; onChange: (messages: string[]) => void }) {
  // With no message yet, one empty box is shown so there is somewhere to type.
  const boxes = messages.length > 0 ? messages : [''];

  function setBox(index: number, value: string) {
    const next = [...boxes];
    next[index] = value;
    onChange(next);
  }

  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs text-muted-foreground">
        One line per box, up to {KIOSK_MESSAGES_MAX_COUNT}. The kiosk shows them one at a time and starts over after the last. Empty boxes are left out when you save.
      </p>
      {boxes.map((message, index) => {
        const length = message.trim().length;
        const tooLong = length > KIOSK_MESSAGE_MAX_LENGTH;
        return (
          <div key={index} className="flex items-center gap-2">
            <Input
              aria-label={`Message ${index + 1}`}
              aria-invalid={tooLong}
              value={message}
              placeholder="e.g. Lockers open 24 hours"
              autoComplete="off"
              disabled={!canChange}
              onChange={(e) => setBox(index, e.target.value)}
            />
            <span className={`w-14 shrink-0 text-right text-xs tabular-nums ${tooLong ? 'text-destructive' : 'text-muted-foreground'}`}>
              {length}/{KIOSK_MESSAGE_MAX_LENGTH}
            </span>
            {boxes.length > 1 ? (
              <Button type="button" variant="outline" size="sm" aria-label={`Remove message ${index + 1}`} disabled={!canChange} onClick={() => onChange(boxes.filter((_, i) => i !== index))}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" disabled={!canChange || boxes.length >= KIOSK_MESSAGES_MAX_COUNT} onClick={() => onChange([...boxes, ''])}>
        <Plus className="mr-1 size-4" aria-hidden="true" />
        Add message
      </Button>
    </div>
  );
}

export function KioskSettingsForm({ form, canChange, onChange, video, onVideoChanged }: KioskSettingsFormProps) {
  // Only a good address gets a link, so the link never points at something the server would refuse.
  const openUrl = appQrOpenUrl(form.appQrUrl);

  return (
    <SectionCard title="Settings">
      <p className="mb-3 text-xs text-muted-foreground">These apply to every kiosk. Kiosks pick up changes within about a minute.</p>
      <Field id="kiosk-phone" label="Support number" hint="Shown on the kiosk Help screen. Leave empty to use the number built into each kiosk.">
        <Input
          id="kiosk-phone"
          value={form.supportPhone}
          placeholder="e.g. +919876543210"
          inputMode="tel"
          autoComplete="off"
          disabled={!canChange}
          onChange={(e) => onChange({ supportPhone: e.target.value })}
        />
      </Field>

      <div className="mt-4">
        <Field
          id="kiosk-qr-url"
          label="App QR address"
          hint="Where the QR code on the idle screen sends people, for example your Play Store link. The address must start with https:// and have no spaces. Leave empty to use the address built into each kiosk."
        >
          <Input
            id="kiosk-qr-url"
            value={form.appQrUrl}
            placeholder="e.g. https://mlock.in/get-app"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            disabled={!canChange}
            onChange={(e) => onChange({ appQrUrl: e.target.value })}
          />
        </Field>
        {openUrl !== null ? (
          <p className="mt-1.5 text-xs">
            <a href={openUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">
              Open this address to test it
            </a>
          </p>
        ) : null}
      </div>

      <label htmlFor="kiosk-show-qr" className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
        <input
          id="kiosk-show-qr"
          type="checkbox"
          role="switch"
          className="mt-0.5 size-4 accent-primary"
          checked={form.idleShowQr}
          disabled={!canChange}
          onChange={(e) => onChange({ idleShowQr: e.target.checked })}
        />
        <span>
          <span className="block text-sm font-medium text-foreground">Show the QR code on the idle screen</span>
          <span className="block text-xs text-muted-foreground">Applies to every idle style. Turn it off to hide the QR code and keep only the touch button.</span>
        </span>
      </label>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-medium text-foreground">Idle screen shows</legend>
        <div role="radiogroup" aria-label="What the idle screen shows" className="grid gap-2 sm:grid-cols-2">
          {STYLE_OPTIONS.map((option) => {
            const selected = form.idleMode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!canChange}
                onClick={() => onChange({ idleMode: option.value })}
                className={`rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  selected ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/50'
                }`}
              >
                <span className="block text-sm font-semibold text-foreground">{option.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{option.description}</span>
              </button>
            );
          })}
        </div>
        {form.idleMode === 'messages' ? <MessagesEditor messages={form.idleMessages} canChange={canChange} onChange={(idleMessages) => onChange({ idleMessages })} /> : null}
        {form.idleMode === 'video' ? (
          <>
            <KioskVideoPanel video={video} onChanged={onVideoChanged} />
            <label htmlFor="kiosk-video-fullscreen" className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
              <input
                id="kiosk-video-fullscreen"
                type="checkbox"
                role="switch"
                className="mt-0.5 size-4 accent-primary"
                checked={form.idleVideoFullScreen}
                disabled={!canChange}
                onChange={(e) => onChange({ idleVideoFullScreen: e.target.checked })}
              />
              <span>
                <span className="block text-sm font-medium text-foreground">Show the video on the whole screen</span>
                <span className="block text-xs text-muted-foreground">
                  The QR code and the touch message are hidden, so people cannot scan the app from the idle screen. Touching the screen still wakes the kiosk.
                </span>
              </span>
            </label>
          </>
        ) : null}
      </fieldset>

      <div className="mt-5">
        <p className="mb-2 text-sm font-medium text-foreground">Idle screen starts after</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="kiosk-idle" label="Home screen (seconds)" hint={SECONDS_HINT}>
            <Input id="kiosk-idle" value={form.idleStartSeconds} inputMode="numeric" autoComplete="off" disabled={!canChange} onChange={(e) => onChange({ idleStartSeconds: e.target.value })} />
          </Field>
          <Field id="kiosk-idle-quiet" label="Mobile number and PIN (seconds)" hint={`${SECONDS_HINT} Also notices with no booking.`}>
            <Input id="kiosk-idle-quiet" value={form.quietIdleSeconds} inputMode="numeric" autoComplete="off" disabled={!canChange} onChange={(e) => onChange({ quietIdleSeconds: e.target.value })} />
          </Field>
          <Field id="kiosk-idle-help" label="Help screen (seconds)" hint={SECONDS_HINT}>
            <Input id="kiosk-idle-help" value={form.helpIdleSeconds} inputMode="numeric" autoComplete="off" disabled={!canChange} onChange={(e) => onChange({ helpIdleSeconds: e.target.value })} />
          </Field>
        </div>
      </div>
    </SectionCard>
  );
}
