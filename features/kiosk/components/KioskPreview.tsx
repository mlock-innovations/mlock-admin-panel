'use client';

import { useSyncExternalStore, type CSSProperties } from 'react';
import SectionCard from '@/components/shared/SectionCard';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { helpNumberPreview, idleStylePreview, type HelpPreview, type IdleStylePreview } from '../lib/kiosk-preview';
import { formatDuration, type IdleTimes } from '../lib/kiosk-timeline';
import { QrBlock, VideoScreen } from './VideoScreen';

export type PreviewScreen = 'home' | 'help' | 'idle';

const SCREEN_OPTIONS: readonly SegmentOption<PreviewScreen>[] = [
  { value: 'home', label: 'Home' },
  { value: 'help', label: 'Help' },
  { value: 'idle', label: 'Idle' },
];

// The kiosk is drawn at its real size (800 by 1280) and shrunk to fit, so the proportions match the real screen.
const KIOSK_WIDTH = 800;
const KIOSK_HEIGHT = 1280;
// The kiosk drawing shrinks to fit the window height, so the whole preview shows without scrolling.
// 350 is the height (in pixels) taken by the page header and the card around the screen.
const MIN_SCALE = 0.3;
const MAX_SCALE = 0.55;
const HEIGHT_TAKEN_BY_PAGE = 350;

function scaleForWindow(windowHeight: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, (windowHeight - HEIGHT_TAKEN_BY_PAGE) / KIOSK_HEIGHT));
}

function subscribeToResize(onChange: () => void): () => void {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

function useWindowHeight(): number {
  return useSyncExternalStore(subscribeToResize, () => window.innerHeight, () => 961);
}

// The kiosk's own colours. The preview always shows the kiosk as it looks, whatever theme the panel is in.
const BRAND = '#62ba46';
const BRAND_SOFT = '#e4f4dd';
const INK = '#1a1a1a';
const PINE = '#0a1904';
const MUTED = '#475467';
const LINE = '#e5e7eb';

const SCREEN_STYLE: CSSProperties = {
  width: KIOSK_WIDTH,
  height: KIOSK_HEIGHT,
  background: '#fff',
  padding: '60px 36px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'space-between',
  boxSizing: 'border-box',
  color: INK,
};

const SLOTS: ReadonlyArray<readonly [number, number]> = [
  [20, 20],
  [190, 20],
  [360, 20],
  [20, 160],
  [360, 160],
  [20, 300],
  [190, 300],
  [360, 300],
];

function LockerArt({ width }: { width: number }) {
  return (
    <svg viewBox="0 0 520 440" width={width} height={(width * 440) / 520} aria-hidden="true">
      {SLOTS.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width={140} height={120} rx={14} fill={BRAND_SOFT} stroke={BRAND} strokeWidth={2} />
          <circle cx={x + 118} cy={y + 60} r={6} fill={BRAND} />
        </g>
      ))}
      <rect x={190} y={160} width={140} height={120} rx={14} fill={PINE} />
      <rect x={235} y={196} width={50} height={46} rx={9} fill={BRAND} />
      <path d="M245 196v-8a15 15 0 0 1 30 0v8" fill="none" stroke={BRAND} strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
}

function Header() {
  return (
    <div style={{ width: '100%', borderBottom: `1px solid ${LINE}`, paddingBottom: 20, display: 'flex' }}>
      <span style={{ background: PINE, color: BRAND, borderRadius: 999, padding: '8px 34px', fontSize: 34, fontWeight: 800 }}>Mlock</span>
    </div>
  );
}

const BUTTON_BASE: CSSProperties = { width: '100%', height: 72, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 };

function HomePreview() {
  return (
    <div style={SCREEN_STYLE}>
      <Header />
      <span style={{ border: `1px solid ${LINE}`, borderRadius: 32, padding: '10px 18px', fontSize: 40, fontWeight: 700, color: BRAND }}>India&apos;s Smart Locker Station</span>
      <p style={{ margin: 0, fontSize: 40, lineHeight: '48px', fontWeight: 700, textAlign: 'center' }}>
        Store your bags.
        <br />
        Explore freely.
      </p>
      <LockerArt width={400} />
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ ...BUTTON_BASE, background: INK, color: '#fff', fontWeight: 700 }}>TOUCH HERE TO RETRIEVE YOUR BELONGINGS</div>
        <div style={{ ...BUTTON_BASE, height: 60, background: '#f3f4f6', border: `1px solid ${LINE}`, color: MUTED, fontSize: 20 }}>Need Help?</div>
      </div>
    </div>
  );
}

function HelpNumber({ help }: { help: HelpPreview }) {
  if (help.kind === 'custom') {
    return <span style={{ fontSize: 76, fontWeight: 800, letterSpacing: '0.02em' }}>{help.number}</span>;
  }
  const text = help.kind === 'built-in' ? "Each kiosk's built-in number" : 'Type a valid number to preview it';
  return <span style={{ fontSize: 34, color: MUTED }}>{text}</span>;
}

function HelpPreviewScreen({ help }: { help: HelpPreview }) {
  return (
    <div style={SCREEN_STYLE}>
      <Header />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28, textAlign: 'center' }}>
        <span style={{ fontSize: 44, fontWeight: 700 }}>Need help?</span>
        <span style={{ fontSize: 28, color: MUTED }}>Call our support team</span>
        <div style={{ border: `2px solid ${BRAND}`, background: BRAND_SOFT, borderRadius: 28, padding: '36px 44px', minWidth: 560 }}>
          <HelpNumber help={help} />
        </div>
      </div>
      <div style={{ ...BUTTON_BASE, background: '#f3f4f6', border: `1px solid ${LINE}`, color: INK, fontWeight: 700 }}>BACK</div>
    </div>
  );
}

function TouchPill() {
  return <span style={{ border: `1px solid ${LINE}`, borderRadius: 32, padding: '18px 36px', fontSize: 26, fontWeight: 700 }}>Touch anywhere to start</span>;
}

function BottomBlock({ showQr }: { showQr: boolean }) {
  // Like the kiosk: the QR code above the touch button, when it is switched on.
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28 }}>
      {showQr ? <QrBlock /> : null}
      <TouchPill />
    </div>
  );
}

function IdlePreview({ style, videoFullScreen, showQr }: { style: IdleStylePreview; videoFullScreen: boolean; showQr: boolean }) {
  if (style.kind === 'video') return <VideoScreen src={style.src} fullScreen={videoFullScreen} showQr={showQr} />;
  if (style.kind === 'logo') {
    // The big logo replaces the small one in the header, like on the kiosk.
    return (
      <div style={SCREEN_STYLE}>
        <div />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 36 }}>
          <span style={{ background: PINE, color: BRAND, borderRadius: 999, padding: '28px 110px', fontSize: 120, fontWeight: 800 }}>Mlock</span>
          <span style={{ fontSize: 40, fontWeight: 700, color: BRAND }}>India&apos;s Smart Locker Station</span>
        </div>
        <BottomBlock showQr={showQr} />
      </div>
    );
  }
  if (style.kind === 'messages') {
    // The kiosk rotates the messages; the preview shows the first one.
    return (
      <div style={SCREEN_STYLE}>
        <Header />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28, textAlign: 'center', padding: '0 24px' }}>
          <span style={{ fontSize: 56, lineHeight: '68px', fontWeight: 700, overflowWrap: 'anywhere' }}>{style.messages[0]}</span>
          <span style={{ fontSize: 24, color: MUTED }}>{style.messages.length === 1 ? '1 message' : `Message 1 of ${style.messages.length}`}</span>
        </div>
        <BottomBlock showQr={showQr} />
      </div>
    );
  }
  return (
    <div style={SCREEN_STYLE}>
      <Header />
      <LockerArt width={560} />
      <BottomBlock showQr={showQr} />
    </div>
  );
}

interface KioskPreviewProps {
  /** The support number as typed in the form, saved or not. */
  phone: string;
  times: IdleTimes;
  /** The idle style and messages as typed in the form, saved or not. */
  idleMode: string;
  idleMessages: readonly string[];
  /** The saved video, played by the video style. */
  videoUrl: string | null;
  /** Whether the video fills the whole screen with nothing over it, as set in the form. */
  videoFullScreen: boolean;
  /** Whether the idle screen draws the QR code, as set in the form. */
  showQr: boolean;
  screen: PreviewScreen;
  onScreenChange: (screen: PreviewScreen) => void;
}

const IDLE_CAPTION: Record<IdleStylePreview['kind'], string> = {
  animation: 'The idle screen shows the locker animation. Touching anywhere returns to Home.',
  logo: 'The idle screen shows the MLock logo. Touching anywhere returns to Home.',
  messages: 'The idle screen shows your messages one at a time, a new one every 6 seconds. This shows the first. Touching anywhere returns to Home.',
  video: 'The idle screen plays your video, muted and on a loop, with the QR code and "Touch to start" on a white panel at the bottom. Touching anywhere returns to Home.',
};

const VIDEO_NO_QR_CAPTION = 'The idle screen plays your video, muted and on a loop, with only "Touch anywhere to start" on a white panel at the bottom. Touching anywhere returns to Home.';

const VIDEO_FULL_SCREEN_CAPTION = 'The idle screen plays your video on the whole screen, muted and on a loop, with nothing over it. Touching anywhere returns to Home.';

export function KioskPreview({ phone, times, idleMode, idleMessages, videoUrl, videoFullScreen, showQr, screen, onScreenChange }: KioskPreviewProps) {
  const help = helpNumberPreview(phone);
  const idle = idleStylePreview(idleMode, idleMessages, videoUrl);
  const scale = scaleForWindow(useWindowHeight());
  const caption: Record<PreviewScreen, string> = {
    home: `The Home screen. After ${formatDuration(times.homeSeconds)} untouched it switches to the idle screen.`,
    help: `The Help screen shows the number as you type it, before you save. After ${formatDuration(times.helpSeconds)} untouched it switches to the idle screen.`,
    idle:
      idle.kind === 'video' && videoFullScreen
        ? VIDEO_FULL_SCREEN_CAPTION
        : idle.kind === 'video' && !showQr
          ? VIDEO_NO_QR_CAPTION
          : IDLE_CAPTION[idle.kind],
  };

  return (
    <SectionCard
      title="Live preview"
      action={<SegmentedControl value={screen} onChange={onScreenChange} options={SCREEN_OPTIONS} ariaLabel="Kiosk screen to preview" />}
    >
      <div className="flex justify-center">
        <div className="rounded-[2rem] border border-border bg-muted/40 p-3 shadow-sm">
          <div
            role="img"
            aria-label={`Preview of the kiosk ${screen} screen`}
            className="overflow-hidden rounded-2xl"
            style={{ width: KIOSK_WIDTH * scale, height: KIOSK_HEIGHT * scale, position: 'relative' }}
          >
            <div style={{ width: KIOSK_WIDTH, height: KIOSK_HEIGHT, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              {screen === 'home' ? <HomePreview /> : screen === 'help' ? <HelpPreviewScreen help={help} /> : <IdlePreview style={idle} videoFullScreen={videoFullScreen} showQr={showQr} />}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">{caption[screen]}</p>
    </SectionCard>
  );
}
