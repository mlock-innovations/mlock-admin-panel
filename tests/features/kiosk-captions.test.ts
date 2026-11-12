import { describe, expect, it } from 'vitest';
import { idleStyleCaption } from '@/features/kiosk/lib/kiosk-captions';
import type { KioskIdleVideo } from '@/features/kiosk/types/kiosk.types';

// The small line under "Idle screen shows" in the stat strip at the top of the Kiosk page.

const VIDEO: KioskIdleVideo = {
  url: 'https://res.cloudinary.com/demo/video/upload/mlock/kiosk/idle.mp4',
  bytes: Math.round(12.34 * 1024 * 1024),
  width: 1080,
  height: 1920,
  sha256: 'a'.repeat(64),
  uploadedAt: '2026-10-27T16:20:00.000Z',
};

describe('idleStyleCaption', () => {
  it('calls the animation and the logo built in', () => {
    expect(idleStyleCaption('animation', 0, null)).toBe('Built-in style');
    expect(idleStyleCaption('logo', 0, null)).toBe('Built-in style');
  });

  it('counts the messages', () => {
    expect(idleStyleCaption('messages', 1, null)).toBe('1 message');
    expect(idleStyleCaption('messages', 3, null)).toBe('3 messages');
  });

  it('describes the saved video for the video style', () => {
    expect(idleStyleCaption('video', 0, VIDEO)).toBe('1080×1920, 12.3 MB');
  });

  it('says so when the video style has no video behind it', () => {
    expect(idleStyleCaption('video', 0, null)).toBe('No video uploaded yet');
  });
});
