import { describe, expect, it } from 'vitest';
import type { KioskSettings } from '@/features/kiosk/types/kiosk.types';
import {
  KIOSK_APP_QR_URL_MAX_LENGTH,
  KIOSK_IDLE_MAX_SECONDS,
  KIOSK_IDLE_MIN_SECONDS,
  KIOSK_IDLE_MODES,
  KIOSK_MESSAGE_MAX_LENGTH,
  KIOSK_MESSAGES_MAX_COUNT,
  appQrOpenUrl,
  kioskDirty,
  parseKioskDraft,
  toKioskDraft,
  type KioskDraft,
} from '@/features/kiosk/lib/kiosk-form';

// The rules for the kiosk screen form. They match the server's, so a value that passes here is never refused there.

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

function problemOf(d: KioskDraft): string {
  const result = parseKioskDraft(d);
  return result.ok ? '' : result.problem;
}

describe('toKioskDraft', () => {
  it('turns the saved settings into text for the form fields', () => {
    expect(toKioskDraft(saved)).toEqual({
      supportPhone: '+919876543210',
      idleStartSeconds: '30',
      quietIdleSeconds: '60',
      helpIdleSeconds: '60',
      idleMode: 'animation',
      idleMessages: [],
      appQrUrl: '',
      idleVideoFullScreen: false,
      idleShowQr: true,
    });
  });
});

describe('parseKioskDraft', () => {
  it('accepts the saved settings as they are', () => {
    expect(parseKioskDraft(draft())).toEqual({ ok: true, value: saved });
  });

  it('trims spaces and turns the idle time into a number', () => {
    expect(parseKioskDraft(draft({ supportPhone: ' +919876543210 ', idleStartSeconds: ' 45 ' }))).toEqual({
      ok: true,
      value: { supportPhone: '+919876543210', idleStartSeconds: 45, quietIdleSeconds: 60, helpIdleSeconds: 60, idleMode: 'animation', idleMessages: [], appQrUrl: '', idleVideoFullScreen: false, idleShowQr: true },
    });
  });

  it('allows an empty support number, so the kiosk uses the number it was built with', () => {
    expect(parseKioskDraft(draft({ supportPhone: '' }))).toEqual({ ok: true, value: { ...saved, supportPhone: '' } });
  });

  it('allows a number with or without a leading plus', () => {
    expect(problemOf(draft({ supportPhone: '9876543210' }))).toBe('');
    expect(problemOf(draft({ supportPhone: '+919876543210' }))).toBe('');
  });

  it('rejects a support number with letters, spaces inside, or the wrong length', () => {
    expect(problemOf(draft({ supportPhone: '98765abc10' }))).toMatch(/Support number/);
    expect(problemOf(draft({ supportPhone: '98765 43210' }))).toMatch(/Support number/);
    expect(problemOf(draft({ supportPhone: '123456' }))).toMatch(/Support number/);
    expect(problemOf(draft({ supportPhone: '1234567890123456' }))).toMatch(/Support number/);
  });

  it('rejects an idle time that is not a whole number', () => {
    for (const bad of ['', '30.5', '3o', '-5', 'abc']) {
      expect(problemOf(draft({ idleStartSeconds: bad }))).toMatch(/Idle time/);
    }
  });

  it('rejects an idle time outside the allowed range and says what the range is', () => {
    expect(KIOSK_IDLE_MIN_SECONDS).toBe(10);
    expect(KIOSK_IDLE_MAX_SECONDS).toBe(600);
    for (const bad of ['9', '601', '0']) {
      const problem = problemOf(draft({ idleStartSeconds: bad }));
      expect(problem).toMatch(/Idle time/);
      expect(problem).toContain('10');
      expect(problem).toContain('600');
    }
  });

  it('accepts the smallest and the largest idle time', () => {
    expect(problemOf(draft({ idleStartSeconds: '10' }))).toBe('');
    expect(problemOf(draft({ idleStartSeconds: '600' }))).toBe('');
  });

  it('keeps the idle mode it was given', () => {
    expect(parseKioskDraft(draft({ idleMode: 'animation' }))).toMatchObject({ ok: true, value: { idleMode: 'animation' } });
  });
});

describe('the app QR address in the form', () => {
  const ADDRESS = 'https://mlock.in/get-app';

  it('allows up to 500 characters, the same as the server', () => {
    expect(KIOSK_APP_QR_URL_MAX_LENGTH).toBe(500);
  });

  it('copies the saved address into the form field', () => {
    expect(toKioskDraft({ ...saved, appQrUrl: ADDRESS }).appQrUrl).toBe(ADDRESS);
  });

  it('allows an empty address, so each kiosk uses the address built into it', () => {
    expect(parseKioskDraft(draft({ appQrUrl: '' }))).toEqual({ ok: true, value: { ...saved, appQrUrl: '' } });
  });

  it('accepts an https address and trims the spaces around it', () => {
    expect(parseKioskDraft(draft({ appQrUrl: '  ' + ADDRESS + '  ' }))).toEqual({ ok: true, value: { ...saved, appQrUrl: ADDRESS } });
  });

  it('refuses an address that is not a plain https address', () => {
    for (const bad of ['http://mlock.in/get-app', 'javascript:alert(1)', 'ftp://mlock.in', 'mlock.in/get-app', 'https://', 'https://mlock.in/get app']) {
      expect(problemOf(draft({ appQrUrl: bad })), bad).toMatch(/App QR address/);
    }
  });

  it('accepts exactly 500 characters and refuses 501', () => {
    expect(problemOf(draft({ appQrUrl: 'https://' + 'a'.repeat(KIOSK_APP_QR_URL_MAX_LENGTH - 8) }))).toBe('');
    expect(problemOf(draft({ appQrUrl: 'https://' + 'a'.repeat(KIOSK_APP_QR_URL_MAX_LENGTH - 7) }))).toMatch(/App QR address/);
  });

  it('counts a changed address as an unsaved change, but not stray spaces', () => {
    expect(kioskDirty(draft({ appQrUrl: ADDRESS }), saved)).toBe(true);
    expect(kioskDirty(draft({ appQrUrl: '   ' }), saved)).toBe(false);
    expect(kioskDirty(draft({ appQrUrl: ' ' + ADDRESS + ' ' }), { ...saved, appQrUrl: ADDRESS })).toBe(false);
  });
});

describe('appQrOpenUrl', () => {
  it('gives the address, without spaces around it, when it is a good https address', () => {
    expect(appQrOpenUrl('https://mlock.in/get-app')).toBe('https://mlock.in/get-app');
    expect(appQrOpenUrl('  https://mlock.in/get-app  ')).toBe('https://mlock.in/get-app');
  });

  it('gives nothing when the address is empty or the server would refuse it', () => {
    const bad = ['', '   ', 'http://mlock.in', 'javascript:alert(1)', 'mlock.in/get-app', 'https://', 'https://mlock.in/get app', 'https://' + 'a'.repeat(KIOSK_APP_QR_URL_MAX_LENGTH - 7)];
    for (const address of bad) {
      expect(appQrOpenUrl(address), address).toBeNull();
    }
  });
});

describe('kioskDirty', () => {
  it('is not dirty when nothing changed, or only spaces differ', () => {
    expect(kioskDirty(draft(), saved)).toBe(false);
    expect(kioskDirty(draft({ supportPhone: ' +919876543210 ', idleStartSeconds: ' 30 ' }), saved)).toBe(false);
  });

  it('is dirty when the support number or the idle time really changed', () => {
    expect(kioskDirty(draft({ supportPhone: '+911234567890' }), saved)).toBe(true);
    expect(kioskDirty(draft({ idleStartSeconds: '45' }), saved)).toBe(true);
  });
});

describe('the quiet-screen and Help idle times', () => {
  it('turns them into numbers, trimming spaces', () => {
    expect(parseKioskDraft(draft({ quietIdleSeconds: ' 90 ', helpIdleSeconds: '120' }))).toMatchObject({
      ok: true,
      value: { quietIdleSeconds: 90, helpIdleSeconds: 120 },
    });
  });

  it('rejects a time that is not a whole number, naming the field', () => {
    for (const bad of ['', '30.5', '3o', '-5', 'abc']) {
      expect(problemOf(draft({ quietIdleSeconds: bad })), bad).toMatch(/Mobile number and PIN time/);
      expect(problemOf(draft({ helpIdleSeconds: bad })), bad).toMatch(/Help screen time/);
    }
  });

  it('rejects a time outside the allowed range and says what the range is', () => {
    for (const bad of ['9', '601', '0']) {
      for (const problem of [problemOf(draft({ quietIdleSeconds: bad })), problemOf(draft({ helpIdleSeconds: bad }))]) {
        expect(problem, bad).not.toBe('');
        expect(problem).toContain('10');
        expect(problem).toContain('600');
      }
    }
  });

  it('accepts the smallest and the largest time', () => {
    expect(problemOf(draft({ quietIdleSeconds: '10', helpIdleSeconds: '600' }))).toBe('');
    expect(problemOf(draft({ quietIdleSeconds: '600', helpIdleSeconds: '10' }))).toBe('');
  });

  it('does not tie them to the Home time', () => {
    expect(problemOf(draft({ idleStartSeconds: '300', quietIdleSeconds: '15', helpIdleSeconds: '10' }))).toBe('');
  });
});

describe('the idle style and messages', () => {
  const withMessages = (idleMessages: string[], idleMode = 'messages') => draft({ idleMode, idleMessages });

  it('offers the animation, the logo, the messages and the video, with the same limits as the server', () => {
    expect([...KIOSK_IDLE_MODES]).toEqual(['animation', 'logo', 'messages', 'video']);
    expect(KIOSK_MESSAGES_MAX_COUNT).toBe(5);
    expect(KIOSK_MESSAGE_MAX_LENGTH).toBe(80);
  });

  it('accepts each style', () => {
    expect(problemOf(draft({ idleMode: 'animation' }))).toBe('');
    expect(problemOf(draft({ idleMode: 'logo' }))).toBe('');
    expect(problemOf(withMessages(['Lockers open 24 hours']))).toBe('');
  });

  it('rejects a style it does not know', () => {
    expect(problemOf(draft({ idleMode: 'hologram' }))).toMatch(/Choose what the idle screen shows/);
    expect(problemOf(draft({ idleMode: '' }))).toMatch(/Choose what the idle screen shows/);
  });

  it('needs at least one real message for the messages style', () => {
    expect(problemOf(withMessages([]))).toMatch(/at least one message/);
    expect(problemOf(withMessages(['', '   ']))).toMatch(/at least one message/);
  });

  it('does not need messages for the other styles', () => {
    expect(problemOf(withMessages([], 'logo'))).toBe('');
    expect(problemOf(withMessages([], 'animation'))).toBe('');
  });

  it('trims the messages and drops blank lines', () => {
    expect(parseKioskDraft(withMessages(['  Lockers open 24 hours ', '', '   ', 'Scan the QR']))).toMatchObject({
      ok: true,
      value: { idleMessages: ['Lockers open 24 hours', 'Scan the QR'] },
    });
  });

  it('keeps the typed messages when another style is chosen', () => {
    expect(parseKioskDraft(withMessages(['Hello'], 'logo'))).toMatchObject({ ok: true, value: { idleMode: 'logo', idleMessages: ['Hello'] } });
  });

  it('rejects more than 5 messages, but does not count blank lines', () => {
    expect(problemOf(withMessages(['1', '2', '3', '4', '5', '6']))).toMatch(/at most 5/);
    expect(problemOf(withMessages(['1', '2', '3', '4', '5', '', '  ']))).toBe('');
  });

  it('rejects a message over 80 characters and accepts exactly 80', () => {
    expect(problemOf(withMessages(['x'.repeat(81)]))).toMatch(/80 characters/);
    expect(problemOf(withMessages(['x'.repeat(80)]))).toBe('');
  });
});

describe('kioskDirty with the new fields', () => {
  const savedWithMessages: KioskSettings = { ...saved, idleMode: 'messages', idleMessages: ['One', 'Two'] };
  const draftOf = (settings: KioskSettings, over: Partial<KioskDraft> = {}): KioskDraft => ({ ...toKioskDraft(settings), ...over });

  it('is dirty when a time or the style changed', () => {
    expect(kioskDirty(draft({ quietIdleSeconds: '90' }), saved)).toBe(true);
    expect(kioskDirty(draft({ helpIdleSeconds: '90' }), saved)).toBe(true);
    expect(kioskDirty(draft({ idleMode: 'logo' }), saved)).toBe(true);
  });

  it('is not dirty when only spaces differ in a time', () => {
    expect(kioskDirty(draft({ quietIdleSeconds: ' 60 ', helpIdleSeconds: ' 60 ' }), saved)).toBe(false);
  });

  it('is dirty when a message changed, was added, was removed or moved', () => {
    expect(kioskDirty(draftOf(savedWithMessages, { idleMessages: ['One', 'Changed'] }), savedWithMessages)).toBe(true);
    expect(kioskDirty(draftOf(savedWithMessages, { idleMessages: ['One', 'Two', 'Three'] }), savedWithMessages)).toBe(true);
    expect(kioskDirty(draftOf(savedWithMessages, { idleMessages: ['One'] }), savedWithMessages)).toBe(true);
    expect(kioskDirty(draftOf(savedWithMessages, { idleMessages: ['Two', 'One'] }), savedWithMessages)).toBe(true);
  });

  it('is not dirty when only spaces or an empty box differ in the messages', () => {
    expect(kioskDirty(draftOf(savedWithMessages), savedWithMessages)).toBe(false);
    expect(kioskDirty(draftOf(savedWithMessages, { idleMessages: [' One ', 'Two', ''] }), savedWithMessages)).toBe(false);
  });
});

describe('the full-screen video switch in the form', () => {
  it('copies the saved switch into the form as a true or false value', () => {
    expect(toKioskDraft({ ...saved, idleVideoFullScreen: true }).idleVideoFullScreen).toBe(true);
    expect(toKioskDraft({ ...saved, idleVideoFullScreen: false }).idleVideoFullScreen).toBe(false);
  });

  it('is saved exactly as it was set', () => {
    expect(parseKioskDraft(draft({ idleVideoFullScreen: true }))).toMatchObject({ ok: true, value: { idleVideoFullScreen: true } });
    expect(parseKioskDraft(draft({ idleVideoFullScreen: false }))).toMatchObject({ ok: true, value: { idleVideoFullScreen: false } });
  });

  it('is still sent when another idle style is chosen, because the server needs it in every save', () => {
    for (const idleMode of ['animation', 'logo']) {
      expect(parseKioskDraft(draft({ idleMode, idleVideoFullScreen: true })), idleMode).toMatchObject({ ok: true, value: { idleVideoFullScreen: true } });
    }
  });

  it('counts flipping the switch as an unsaved change, and leaving it alone as no change', () => {
    expect(kioskDirty(draft({ idleVideoFullScreen: true }), saved)).toBe(true);
    expect(kioskDirty(draft({ idleVideoFullScreen: false }), saved)).toBe(false);
    expect(kioskDirty(draft({ idleVideoFullScreen: false }), { ...saved, idleVideoFullScreen: true })).toBe(true);
    expect(kioskDirty(draft({ idleVideoFullScreen: true }), { ...saved, idleVideoFullScreen: true })).toBe(false);
  });
});

describe('the show-QR-code switch in the form', () => {
  it('copies the saved switch into the form as a true or false value', () => {
    expect(toKioskDraft({ ...saved, idleShowQr: true }).idleShowQr).toBe(true);
    expect(toKioskDraft({ ...saved, idleShowQr: false }).idleShowQr).toBe(false);
  });

  it('is saved exactly as it was set', () => {
    expect(parseKioskDraft(draft({ idleShowQr: true }))).toMatchObject({ ok: true, value: { idleShowQr: true } });
    expect(parseKioskDraft(draft({ idleShowQr: false }))).toMatchObject({ ok: true, value: { idleShowQr: false } });
  });

  it('is sent with every idle style, because the server needs it in every save', () => {
    for (const idleMode of ['animation', 'logo']) {
      expect(parseKioskDraft(draft({ idleMode, idleShowQr: false })), idleMode).toMatchObject({ ok: true, value: { idleShowQr: false } });
    }
    expect(parseKioskDraft(draft({ idleMode: 'messages', idleMessages: ['Hello'], idleShowQr: false }))).toMatchObject({ ok: true, value: { idleShowQr: false } });
  });

  it('counts flipping the switch as an unsaved change, and leaving it alone as no change', () => {
    expect(kioskDirty(draft({ idleShowQr: false }), saved)).toBe(true);
    expect(kioskDirty(draft({ idleShowQr: true }), saved)).toBe(false);
    expect(kioskDirty(draft({ idleShowQr: true }), { ...saved, idleShowQr: false })).toBe(true);
    expect(kioskDirty(draft({ idleShowQr: false }), { ...saved, idleShowQr: false })).toBe(false);
  });
});
