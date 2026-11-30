import { KIOSK_MESSAGES_MAX_COUNT, SUPPORT_PHONE_PATTERN, cleanKioskMessages } from './kiosk-form';

export type HelpPreview = { kind: 'built-in' } | { kind: 'custom'; number: string } | { kind: 'invalid' };

/** What the preview's Help screen shows for the number typed in the form (before it is saved). */
export function helpNumberPreview(phone: string): HelpPreview {
  const trimmed = phone.trim();
  if (trimmed === '') return { kind: 'built-in' };
  return SUPPORT_PHONE_PATTERN.test(trimmed) ? { kind: 'custom', number: trimmed } : { kind: 'invalid' };
}

export type IdleStylePreview = { kind: 'animation' } | { kind: 'logo' } | { kind: 'messages'; messages: string[] } | { kind: 'video'; src: string };

/** What the preview's idle screen shows for the style and messages typed in the form. It mirrors the kiosk. */
export function idleStylePreview(mode: string, messages: readonly string[], videoUrl: string | null = null): IdleStylePreview {
  if (mode === 'video') {
    // With no video, the kiosk falls back to the animation so the screen is never blank.
    return videoUrl !== null && videoUrl !== '' ? { kind: 'video', src: videoUrl } : { kind: 'animation' };
  }
  if (mode === 'logo') return { kind: 'logo' };
  if (mode === 'messages') {
    const shown = cleanKioskMessages(messages).slice(0, KIOSK_MESSAGES_MAX_COUNT);
    // With nothing to show, the kiosk falls back to the animation so the screen is never blank.
    return shown.length > 0 ? { kind: 'messages', messages: shown } : { kind: 'animation' };
  }
  return { kind: 'animation' };
}
