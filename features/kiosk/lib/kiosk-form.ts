import type { KioskIdleMode, KioskSettings } from '../types/kiosk.types';

// The same limits the server enforces, so a value that passes here is never refused there.
export const KIOSK_IDLE_MIN_SECONDS = 10;
export const KIOSK_IDLE_MAX_SECONDS = 600;
export const KIOSK_IDLE_MODES: readonly KioskIdleMode[] = ['animation', 'logo', 'messages', 'video'];
export const KIOSK_MESSAGES_MAX_COUNT = 5;
export const KIOSK_MESSAGE_MAX_LENGTH = 80;
/** The longest app QR address the server accepts. */
export const KIOSK_APP_QR_URL_MAX_LENGTH = 500;

/** Empty is allowed (the kiosk then uses its built-in number). Otherwise 7 to 15 digits with an optional leading +. */
export const SUPPORT_PHONE_PATTERN = /^(\+?[0-9]{7,15})?$/;
const SECONDS_PATTERN = /^[0-9]+$/;
/** A plain https address with no spaces. Empty is allowed separately (the kiosk then uses its built-in address). */
const APP_QR_URL_PATTERN = /^https:\/\/\S+$/;

/** What the form fields hold. Everything is text, because that is what people type. */
export interface KioskDraft {
  supportPhone: string;
  appQrUrl: string;
  idleStartSeconds: string;
  quietIdleSeconds: string;
  helpIdleSeconds: string;
  idleMode: string;
  /** One entry per message box, exactly as typed (blank boxes are allowed while editing). */
  idleMessages: string[];
  /** The full-screen video switch. A real on or off, not text. */
  idleVideoFullScreen: boolean;
  /** The show-QR-code switch. A real on or off, not text. */
  idleShowQr: boolean;
}

export type ParsedKioskDraft = { ok: true; value: KioskSettings } | { ok: false; problem: string };

export function toKioskDraft(settings: KioskSettings): KioskDraft {
  return {
    supportPhone: settings.supportPhone,
    appQrUrl: settings.appQrUrl,
    idleStartSeconds: String(settings.idleStartSeconds),
    quietIdleSeconds: String(settings.quietIdleSeconds),
    helpIdleSeconds: String(settings.helpIdleSeconds),
    idleMode: settings.idleMode,
    idleMessages: [...settings.idleMessages],
    idleVideoFullScreen: settings.idleVideoFullScreen,
    idleShowQr: settings.idleShowQr,
  };
}

/** What would be saved from the message boxes: each message trimmed, blank boxes dropped. */
export function cleanKioskMessages(messages: readonly string[]): string[] {
  return messages.map((message) => message.trim()).filter((message) => message !== '');
}

export function trimKioskDraft(draft: KioskDraft): KioskDraft {
  return {
    supportPhone: draft.supportPhone.trim(),
    appQrUrl: draft.appQrUrl.trim(),
    idleStartSeconds: draft.idleStartSeconds.trim(),
    quietIdleSeconds: draft.quietIdleSeconds.trim(),
    helpIdleSeconds: draft.helpIdleSeconds.trim(),
    idleMode: draft.idleMode.trim(),
    idleMessages: cleanKioskMessages(draft.idleMessages),
    idleVideoFullScreen: draft.idleVideoFullScreen,
    idleShowQr: draft.idleShowQr,
  };
}

function rangeProblem(name: string): string {
  return name + ' must be a whole number of seconds, from ' + KIOSK_IDLE_MIN_SECONDS + ' to ' + KIOSK_IDLE_MAX_SECONDS;
}

/** The seconds, or null when the text is not a whole number in the allowed range. */
function seconds(text: string): number | null {
  if (!SECONDS_PATTERN.test(text)) return null;
  const value = Number(text);
  return value < KIOSK_IDLE_MIN_SECONDS || value > KIOSK_IDLE_MAX_SECONDS ? null : value;
}

function isIdleMode(value: string): value is KioskIdleMode {
  return (KIOSK_IDLE_MODES as readonly string[]).includes(value);
}

export interface ParseKioskOptions {
  /** Whether a video has been uploaded. The video style can only be chosen when one has. Defaults to false. */
  hasVideo?: boolean;
}

/** Checks the form. Returns the settings to save, or the problem in plain words. */
export function parseKioskDraft(draft: KioskDraft, options: ParseKioskOptions = {}): ParsedKioskDraft {
  const t = trimKioskDraft(draft);
  if (!SUPPORT_PHONE_PATTERN.test(t.supportPhone)) {
    return { ok: false, problem: 'Support number must be 7 to 15 digits, with an optional + at the start' };
  }
  if (t.appQrUrl.length > KIOSK_APP_QR_URL_MAX_LENGTH || (t.appQrUrl !== '' && !APP_QR_URL_PATTERN.test(t.appQrUrl))) {
    return { ok: false, problem: 'App QR address must start with https:// and have no spaces, up to ' + KIOSK_APP_QR_URL_MAX_LENGTH + ' characters' };
  }
  const home = seconds(t.idleStartSeconds);
  if (home === null) return { ok: false, problem: rangeProblem('Idle time') };
  const quiet = seconds(t.quietIdleSeconds);
  if (quiet === null) return { ok: false, problem: rangeProblem('Mobile number and PIN time') };
  const help = seconds(t.helpIdleSeconds);
  if (help === null) return { ok: false, problem: rangeProblem('Help screen time') };
  if (!isIdleMode(t.idleMode)) return { ok: false, problem: 'Choose what the idle screen shows' };
  if (t.idleMessages.length > KIOSK_MESSAGES_MAX_COUNT) {
    return { ok: false, problem: 'Use at most ' + KIOSK_MESSAGES_MAX_COUNT + ' messages' };
  }
  if (t.idleMessages.some((message) => message.length > KIOSK_MESSAGE_MAX_LENGTH)) {
    return { ok: false, problem: 'Each message can be at most ' + KIOSK_MESSAGE_MAX_LENGTH + ' characters' };
  }
  if (t.idleMode === 'messages' && t.idleMessages.length === 0) {
    return { ok: false, problem: 'Add at least one message to use the messages style' };
  }
  if (t.idleMode === 'video' && options.hasVideo !== true) {
    return { ok: false, problem: 'Upload a video to use the video style' };
  }
  return {
    ok: true,
    value: {
      supportPhone: t.supportPhone,
      appQrUrl: t.appQrUrl,
      idleStartSeconds: home,
      quietIdleSeconds: quiet,
      helpIdleSeconds: help,
      idleMode: t.idleMode,
      idleMessages: t.idleMessages,
      idleVideoFullScreen: t.idleVideoFullScreen,
      idleShowQr: t.idleShowQr,
    },
  };
}

/** The address the form's "Open this address" link points to: the trimmed address when the server would accept it, otherwise null. */
export function appQrOpenUrl(address: string): string | null {
  const trimmed = address.trim();
  return trimmed !== '' && trimmed.length <= KIOSK_APP_QR_URL_MAX_LENGTH && APP_QR_URL_PATTERN.test(trimmed) ? trimmed : null;
}

export function kioskDirty(draft: KioskDraft, saved: KioskSettings): boolean {
  const t = trimKioskDraft(draft);
  const s = toKioskDraft(saved);
  return (
    t.supportPhone !== s.supportPhone ||
    t.appQrUrl !== s.appQrUrl ||
    t.idleVideoFullScreen !== s.idleVideoFullScreen ||
    t.idleShowQr !== s.idleShowQr ||
    t.idleStartSeconds !== s.idleStartSeconds ||
    t.quietIdleSeconds !== s.quietIdleSeconds ||
    t.helpIdleSeconds !== s.helpIdleSeconds ||
    t.idleMode !== s.idleMode ||
    t.idleMessages.length !== s.idleMessages.length ||
    t.idleMessages.some((message, index) => message !== s.idleMessages[index])
  );
}
