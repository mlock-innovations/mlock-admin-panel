import { describe, expect, it } from 'vitest';
import type { KioskSettings } from '@/features/kiosk/types/kiosk.types';
import { kioskDirty, parseKioskDraft, toKioskDraft, type KioskDraft } from '@/features/kiosk/lib/kiosk-form';

// The video idle style: it can only be chosen once a video has been uploaded (the server refuses it otherwise).

const saved: KioskSettings = {
  supportPhone: '+919876543210',
  idleStartSeconds: 30,
  quietIdleSeconds: 60,
  helpIdleSeconds: 60,
  idleMode: 'animation',
  idleMessages: [],
  appQrUrl: '',
  idleVideoFullScreen: false,
  idleShowQr: true,
};
const draft = (over: Partial<KioskDraft> = {}): KioskDraft => ({ ...toKioskDraft(saved), ...over });

const NEEDS_VIDEO = /Upload a video to use the video style/;

function problemOf(d: KioskDraft, options?: { hasVideo?: boolean }): string {
  const result = options === undefined ? parseKioskDraft(d) : parseKioskDraft(d, options);
  return result.ok ? '' : result.problem;
}

describe('the video style in the form', () => {
  it('is accepted when a video has been uploaded', () => {
    expect(parseKioskDraft(draft({ idleMode: 'video' }), { hasVideo: true })).toMatchObject({ ok: true, value: { idleMode: 'video' } });
  });

  it('is refused in plain words when there is no video', () => {
    expect(problemOf(draft({ idleMode: 'video' }))).toMatch(NEEDS_VIDEO);
    expect(problemOf(draft({ idleMode: 'video' }), { hasVideo: false })).toMatch(NEEDS_VIDEO);
  });

  it('does not need any messages', () => {
    expect(problemOf(draft({ idleMode: 'video', idleMessages: [] }), { hasVideo: true })).toBe('');
  });

  it('keeps the messages that were typed, like the logo style does', () => {
    expect(parseKioskDraft(draft({ idleMode: 'video', idleMessages: ['Hello'] }), { hasVideo: true })).toMatchObject({
      ok: true,
      value: { idleMode: 'video', idleMessages: ['Hello'] },
    });
  });

  it('does not change how the other styles are checked', () => {
    expect(problemOf(draft({ idleMode: 'animation' }))).toBe('');
    expect(problemOf(draft({ idleMode: 'logo' }))).toBe('');
    expect(problemOf(draft({ idleMode: 'messages', idleMessages: ['Hello'] }))).toBe('');
    expect(problemOf(draft({ idleMode: 'messages', idleMessages: [] }), { hasVideo: true })).toMatch(/at least one message/);
    expect(problemOf(draft({ idleMode: 'hologram' }), { hasVideo: true })).toMatch(/Choose what the idle screen shows/);
  });

  it('still checks the other fields first', () => {
    expect(problemOf(draft({ idleMode: 'video', supportPhone: '123' }), { hasVideo: true })).toMatch(/Support number/);
  });

  it('counts a change to or from the video style as a change to save', () => {
    expect(kioskDirty(draft({ idleMode: 'video' }), saved)).toBe(true);
    expect(kioskDirty(draft({ idleMode: 'video' }), { ...saved, idleMode: 'video' })).toBe(false);
  });
});

describe('the full-screen switch with the video style', () => {
  it('is saved together with the video style', () => {
    expect(parseKioskDraft(draft({ idleMode: 'video', idleVideoFullScreen: true }), { hasVideo: true })).toMatchObject({
      ok: true,
      value: { idleMode: 'video', idleVideoFullScreen: true },
    });
  });

  it('does not let the switch get around the need for a video', () => {
    expect(problemOf(draft({ idleMode: 'video', idleVideoFullScreen: true }))).toMatch(NEEDS_VIDEO);
  });
});

describe('the show-QR-code switch with the video style', () => {
  it('is saved together with the video style, in either position', () => {
    for (const idleShowQr of [true, false]) {
      expect(parseKioskDraft(draft({ idleMode: 'video', idleShowQr }), { hasVideo: true })).toMatchObject({
        ok: true,
        value: { idleMode: 'video', idleShowQr },
      });
    }
  });
});
