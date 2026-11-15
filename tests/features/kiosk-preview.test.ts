import { describe, expect, it } from 'vitest';
import { helpNumberPreview, idleStylePreview } from '@/features/kiosk/lib/kiosk-preview';

// The Help screen in the live preview shows what a kiosk would show, using what is typed in the form (before saving).

describe('helpNumberPreview', () => {
  it('says the built-in number is used when the field is empty', () => {
    expect(helpNumberPreview('')).toEqual({ kind: 'built-in' });
    expect(helpNumberPreview('   ')).toEqual({ kind: 'built-in' });
  });

  it('shows a valid number as typed, without surrounding spaces', () => {
    expect(helpNumberPreview('+919876543210')).toEqual({ kind: 'custom', number: '+919876543210' });
    expect(helpNumberPreview(' 9876543210 ')).toEqual({ kind: 'custom', number: '9876543210' });
  });

  it('shows nothing misleading while the number is not valid yet', () => {
    expect(helpNumberPreview('98765abc')).toEqual({ kind: 'invalid' });
    expect(helpNumberPreview('123')).toEqual({ kind: 'invalid' });
    expect(helpNumberPreview('98765 43210')).toEqual({ kind: 'invalid' });
  });
});

// The idle screen in the live preview shows what a kiosk would show for the style and messages typed in the form.

describe('idleStylePreview', () => {
  it('shows the animation by default and for a style the kiosk does not know', () => {
    expect(idleStylePreview('animation', [])).toEqual({ kind: 'animation' });
    expect(idleStylePreview('hologram', ['Hello'])).toEqual({ kind: 'animation' });
  });

  it('shows the logo', () => {
    expect(idleStylePreview('logo', ['Hello'])).toEqual({ kind: 'logo' });
  });

  it('shows the messages as they would appear: trimmed, without blank lines', () => {
    expect(idleStylePreview('messages', ['  Lockers open 24 hours ', '', '   ', 'Scan the QR'])).toEqual({
      kind: 'messages',
      messages: ['Lockers open 24 hours', 'Scan the QR'],
    });
  });

  it('shows the animation instead when there is no real message, like the kiosk does', () => {
    expect(idleStylePreview('messages', [])).toEqual({ kind: 'animation' });
    expect(idleStylePreview('messages', ['', '  '])).toEqual({ kind: 'animation' });
  });

  it('shows at most the first 5 messages', () => {
    expect(idleStylePreview('messages', ['1', '2', '3', '4', '5', '6', '7'])).toEqual({ kind: 'messages', messages: ['1', '2', '3', '4', '5'] });
  });
});
