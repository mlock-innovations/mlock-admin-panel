import { KIOSK_SCREEN_HEIGHT, KIOSK_SCREEN_WIDTH } from '../lib/kiosk-video';

// The kiosk's video idle screen, drawn at the kiosk's real size (800 by 1280) so it can be shrunk to fit like the other
// previews. The video fills the whole screen and its edges are cropped; a white panel with the QR code and the touch
// button sits over its bottom, exactly as on the kiosk (src/screens/IdleScreen.tsx in the kiosk app).

// The kiosk's own colours, as in KioskPreview.
const INK = '#1a1a1a';
const MUTED = '#475467';
const LINE = '#e5e7eb';

// The pieces of the white panel, in pixels, read from the kiosk's classes: py-8, the 180 px QR code with a gap-3 and
// a 28 px caption, gap-6, and a button made of 32 px of text height, 32 px of padding and a 2 px border.
const PANEL_PADDING_Y = 32;
const QR_SIZE = 180;
const QR_CAPTION_GAP = 12;
const QR_CAPTION_HEIGHT = 28;
const PANEL_GAP = 24;
const BUTTON_HEIGHT = 66;

/** How tall the white panel is on the kiosk when a QR code is shown, in pixels. It hides the bottom of the video. */
export const KIOSK_VIDEO_PANEL_HEIGHT = PANEL_PADDING_Y * 2 + QR_SIZE + QR_CAPTION_GAP + QR_CAPTION_HEIGHT + PANEL_GAP + BUTTON_HEIGHT;

/** The share of the screen height the white panel covers, as a whole percent. */
export const KIOSK_VIDEO_PANEL_PERCENT = Math.round((KIOSK_VIDEO_PANEL_HEIGHT / KIOSK_SCREEN_HEIGHT) * 100);

// A stand-in for the QR code. It is a fixed pattern in grey, so nobody mistakes it for one that can be scanned.
const MODULES = 25;
const QUIET_ZONE = 4;
const FINDER_ORIGINS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, MODULES - 7],
  [MODULES - 7, 0],
];

/** The corner squares every QR code has: true for dark, false for light, null when the position is not inside one. */
function finderModule(row: number, col: number): boolean | null {
  for (const [top, left] of FINDER_ORIGINS) {
    const r = row - top;
    const c = col - left;
    if (r >= -1 && r <= 7 && c >= -1 && c <= 7) {
      if (r < 0 || r > 6 || c < 0 || c > 6) return false;
      return r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
    }
  }
  return null;
}

function buildPlaceholderPath(): string {
  const squares: string[] = [];
  for (let row = 0; row < MODULES; row += 1) {
    for (let col = 0; col < MODULES; col += 1) {
      const dark = finderModule(row, col) ?? (row * 7 + col * 13 + row * col) % 5 < 2;
      if (dark) squares.push(`M${col + QUIET_ZONE},${row + QUIET_ZONE}h1v1h-1z`);
    }
  }
  return squares.join('');
}

const PLACEHOLDER_PATH = buildPlaceholderPath();
const PLACEHOLDER_SIDE = MODULES + QUIET_ZONE * 2;

function QrPlaceholder() {
  return (
    <svg viewBox={`0 0 ${PLACEHOLDER_SIDE} ${PLACEHOLDER_SIDE}`} width={QR_SIZE} height={QR_SIZE} shapeRendering="crispEdges" aria-hidden="true">
      <rect width={PLACEHOLDER_SIDE} height={PLACEHOLDER_SIDE} fill="#ffffff" />
      <path d={PLACEHOLDER_PATH} fill="#9ca3af" />
    </svg>
  );
}

/** The QR code with its caption, as the kiosk draws it above the touch button. The code itself is a grey stand-in. */
export function QrBlock() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: QR_CAPTION_GAP }}>
      <QrPlaceholder />
      <span style={{ fontSize: 20, lineHeight: `${QR_CAPTION_HEIGHT}px`, color: MUTED }}>Scan to get the MLock app</span>
    </div>
  );
}

export function VideoScreen({ src, fullScreen = false, showQr = true }: { src: string; fullScreen?: boolean; showQr?: boolean }) {
  return (
    <div
      style={{
        position: 'relative',
        width: KIOSK_SCREEN_WIDTH,
        height: KIOSK_SCREEN_HEIGHT,
        background: '#000',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        alignItems: 'center',
      }}
    >
      <video
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
      />
      {fullScreen ? null : (
      <div
        style={{
          position: 'relative',
          width: '100%',
          boxSizing: 'border-box',
          background: '#fff',
          padding: `${PANEL_PADDING_Y}px 36px`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: PANEL_GAP,
        }}
      >
        {showQr ? <QrBlock /> : null}
        <span style={{ border: `1px solid ${LINE}`, borderRadius: 32, padding: '16px 32px', fontSize: 24, lineHeight: '32px', fontWeight: 700, color: INK }}>
          Touch anywhere to start
        </span>
      </div>
      )}
    </div>
  );
}
