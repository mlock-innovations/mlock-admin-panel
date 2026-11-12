import { describe, expect, it } from 'vitest';
import {
  KIOSK_SCREEN_HEIGHT,
  KIOSK_SCREEN_WIDTH,
  KIOSK_VIDEO_MAX_BYTES,
  KIOSK_VIDEO_MIN_WIDTH,
  checkVideoFile,
  checkVideoSize,
  cropForKioskScreen,
  describeCrop,
  type VideoCheck,
} from '@/features/kiosk/lib/kiosk-video';

// The checks and the crop maths for the kiosk video. They mirror the server's rules (same limits, same order, same
// wording), so a video that passes here is not refused there, except for the codec, which only the server can read.

const MB = 1024 * 1024;
const problemOf = (check: VideoCheck): string => (check.ok ? '' : check.problem);
const mp4 = (size: number) => ({ name: 'idle.mp4', type: 'video/mp4', size });

describe('the limits', () => {
  it('are the same as the server and the kiosk screen', () => {
    expect(KIOSK_VIDEO_MAX_BYTES).toBe(50 * MB);
    expect(KIOSK_VIDEO_MIN_WIDTH).toBe(720);
    expect(KIOSK_SCREEN_WIDTH).toBe(800);
    expect(KIOSK_SCREEN_HEIGHT).toBe(1280);
  });
});

describe('checkVideoFile', () => {
  it('accepts an MP4 file of a normal size', () => {
    expect(checkVideoFile(mp4(10 * MB))).toEqual({ ok: true });
  });

  it('accepts exactly 50 MB and refuses one byte more', () => {
    expect(checkVideoFile(mp4(KIOSK_VIDEO_MAX_BYTES))).toEqual({ ok: true });
    expect(problemOf(checkVideoFile(mp4(KIOSK_VIDEO_MAX_BYTES + 1)))).toMatch(/The limit is 50 MB/);
  });

  it('says how big the video is when it is too big', () => {
    expect(problemOf(checkVideoFile(mp4(Math.round(61.3 * MB))))).toBe('This video is 61.3 MB. The limit is 50 MB.');
  });

  it('refuses an empty file', () => {
    expect(problemOf(checkVideoFile(mp4(0)))).toMatch(/empty/);
  });

  it('accepts a file with no type when its name ends in .mp4, in any letter case', () => {
    expect(checkVideoFile({ name: 'idle.mp4', type: '', size: MB })).toEqual({ ok: true });
    expect(checkVideoFile({ name: 'IDLE.MP4', type: '', size: MB })).toEqual({ ok: true });
  });

  it('refuses anything that is not an MP4', () => {
    expect(problemOf(checkVideoFile({ name: 'idle.webm', type: 'video/webm', size: MB }))).toMatch(/not an MP4 video/);
    expect(problemOf(checkVideoFile({ name: 'idle.png', type: 'image/png', size: MB }))).toMatch(/not an MP4 video/);
    expect(problemOf(checkVideoFile({ name: 'clip.avi', type: '', size: MB }))).toMatch(/not an MP4 video/);
  });

  it('says so when the file is a QuickTime movie', () => {
    expect(problemOf(checkVideoFile({ name: 'idle.mov', type: 'video/quicktime', size: MB }))).toMatch(/QuickTime movie, not an MP4/);
  });

  it('checks the size before the type, like the server', () => {
    expect(problemOf(checkVideoFile({ name: 'idle.webm', type: 'video/webm', size: 70 * MB }))).toMatch(/The limit is 50 MB/);
  });
});

describe('checkVideoSize', () => {
  it('accepts a portrait video at least 720 pixels wide', () => {
    expect(checkVideoSize({ width: 1080, height: 1920 })).toEqual({ ok: true });
    expect(checkVideoSize({ width: 720, height: 1280 })).toEqual({ ok: true });
    expect(checkVideoSize({ width: 720, height: 721 })).toEqual({ ok: true });
  });

  it('refuses a video that is wider than tall, or square, and shows its size', () => {
    expect(problemOf(checkVideoSize({ width: 1920, height: 1080 }))).toMatch(/1920×1080, which is not portrait/);
    expect(problemOf(checkVideoSize({ width: 1080, height: 1080 }))).toMatch(/not portrait/);
  });

  it('refuses a video narrower than 720 pixels and says how wide it is', () => {
    const problem = problemOf(checkVideoSize({ width: 540, height: 960 }));
    expect(problem).toMatch(/540 pixels wide/);
    expect(problem).toMatch(/at least 720 pixels/);
  });

  it('checks the orientation before the width, like the server', () => {
    expect(problemOf(checkVideoSize({ width: 600, height: 500 }))).toMatch(/not portrait/);
  });

  it('refuses a size that could not be read', () => {
    expect(problemOf(checkVideoSize({ width: 0, height: 0 }))).toMatch(/could not be read/);
    expect(problemOf(checkVideoSize({ width: Number.NaN, height: 1920 }))).toMatch(/could not be read/);
    expect(problemOf(checkVideoSize({ width: 1080, height: Number.POSITIVE_INFINITY }))).toMatch(/could not be read/);
  });
});

describe('cropForKioskScreen', () => {
  it('cuts nothing when the video has the same shape as the screen', () => {
    expect(cropForKioskScreen({ width: 800, height: 1280 })).toEqual({ edge: 'none', percent: 0 });
    expect(cropForKioskScreen({ width: 1600, height: 2560 })).toEqual({ edge: 'none', percent: 0 });
  });

  it('cuts the top and the bottom of a video that is taller than the screen', () => {
    expect(cropForKioskScreen({ width: 1080, height: 1920 })).toEqual({ edge: 'top-and-bottom', percent: 10 });
    expect(cropForKioskScreen({ width: 720, height: 1280 })).toEqual({ edge: 'top-and-bottom', percent: 10 });
  });

  it('cuts the left and the right of a video that is wider than the screen', () => {
    expect(cropForKioskScreen({ width: 720, height: 960 })).toEqual({ edge: 'sides', percent: 17 });
    expect(cropForKioskScreen({ width: 1080, height: 1350 })).toEqual({ edge: 'sides', percent: 22 });
  });

  it('counts a difference too small to see as nothing cut', () => {
    expect(cropForKioskScreen({ width: 801, height: 1280 })).toEqual({ edge: 'none', percent: 0 });
  });
});

describe('describeCrop', () => {
  it('says nothing is cut when nothing is', () => {
    expect(describeCrop({ edge: 'none', percent: 0 })).toBe('The whole picture fits the screen. Nothing is cut off.');
  });

  it('says how much is cut and where', () => {
    expect(describeCrop({ edge: 'top-and-bottom', percent: 10 })).toBe('About 10% of the picture is cut off, split between the top and the bottom.');
    expect(describeCrop({ edge: 'sides', percent: 17 })).toBe('About 17% of the picture is cut off, split between the left and the right.');
  });
});
