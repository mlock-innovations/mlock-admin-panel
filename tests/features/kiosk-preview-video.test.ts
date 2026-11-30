import { describe, expect, it } from 'vitest';
import { idleStylePreview } from '@/features/kiosk/lib/kiosk-preview';

// The idle screen in the live preview plays the uploaded video, as long as there is one, like the kiosk does.

const VIDEO_URL = 'https://res.cloudinary.com/demo/video/upload/mlock/kiosk/idle.mp4';

describe('idleStylePreview with the video style', () => {
  it('shows the uploaded video', () => {
    expect(idleStylePreview('video', [], VIDEO_URL)).toEqual({ kind: 'video', src: VIDEO_URL });
  });

  it('shows the animation instead when there is no video, so the screen is never blank', () => {
    expect(idleStylePreview('video', [])).toEqual({ kind: 'animation' });
    expect(idleStylePreview('video', [], null)).toEqual({ kind: 'animation' });
    expect(idleStylePreview('video', [], '')).toEqual({ kind: 'animation' });
  });

  it('ignores the video when another style is chosen', () => {
    expect(idleStylePreview('logo', [], VIDEO_URL)).toEqual({ kind: 'logo' });
    expect(idleStylePreview('animation', [], VIDEO_URL)).toEqual({ kind: 'animation' });
  });

  it('keeps showing the messages for the messages style', () => {
    expect(idleStylePreview('messages', ['Hello'], VIDEO_URL)).toEqual({ kind: 'messages', messages: ['Hello'] });
  });

  it('still shows the animation for a style it does not know', () => {
    expect(idleStylePreview('hologram', [], VIDEO_URL)).toEqual({ kind: 'animation' });
  });
});
