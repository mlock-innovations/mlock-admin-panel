import { describe, expect, it } from 'vitest';
import { restartNoticeVisible } from '@/features/kiosk/lib/kiosk-restart-status';
import type { KioskRestartSummary } from '@/features/kiosk/types/kiosk.types';

// When the blue "Restart requested" message is shown. It must not stay on screen after the kiosks have restarted,
// and it must not blink away in the moment between the click and the first fresh kiosk list.

const CLICKED_AT = 1_000_000;

function summary(restarted: number, waiting: number, notReporting: number): KioskRestartSummary {
  return { total: restarted + waiting + notReporting, restarted, waiting, notReporting };
}

describe('the "Restart requested" message', () => {
  it('is not shown when no restart was requested', () => {
    expect(restartNoticeVisible(null, null)).toBe(false);
    expect(restartNoticeVisible(null, { receivedAt: CLICKED_AT + 5_000, summary: summary(0, 2, 0) })).toBe(false);
  });

  it('stays while the kiosk list is not available, because nothing can say the restart is over', () => {
    expect(restartNoticeVisible(CLICKED_AT, null)).toBe(true);
  });

  it('stays while the list on screen is not newer than the click', () => {
    expect(restartNoticeVisible(CLICKED_AT, { receivedAt: CLICKED_AT - 5_000, summary: summary(1, 0, 0) })).toBe(true);
    expect(restartNoticeVisible(CLICKED_AT, { receivedAt: CLICKED_AT, summary: summary(1, 0, 0) })).toBe(true);
  });

  it('stays while a kiosk is still waiting', () => {
    expect(restartNoticeVisible(CLICKED_AT, { receivedAt: CLICKED_AT + 5_000, summary: summary(1, 1, 0) })).toBe(true);
  });

  it('goes once no kiosk is waiting, even when some are not reporting or there are none', () => {
    expect(restartNoticeVisible(CLICKED_AT, { receivedAt: CLICKED_AT + 5_000, summary: summary(2, 0, 0) })).toBe(false);
    expect(restartNoticeVisible(CLICKED_AT, { receivedAt: CLICKED_AT + 5_000, summary: summary(1, 0, 1) })).toBe(false);
    expect(restartNoticeVisible(CLICKED_AT, { receivedAt: CLICKED_AT + 5_000, summary: summary(0, 0, 0) })).toBe(false);
  });
});
