// The rules for the kiosk's idle video, and the maths for how it is cropped on the kiosk screen.
// They match the server's rules (same limits, same order, same wording), so a video that passes here is not refused
// there. The one exception is the codec (H.264): a browser can play many codecs, so only the server can tell.

const MEGABYTE = 1024 * 1024;

export const KIOSK_VIDEO_MAX_BYTES = 50 * MEGABYTE;
export const KIOSK_VIDEO_MIN_WIDTH = 720;

// The kiosk screen, in pixels. The video always fills it.
export const KIOSK_SCREEN_WIDTH = 800;
export const KIOSK_SCREEN_HEIGHT = 1280;

export type VideoCheck = { ok: true } | { ok: false; problem: string };

const OK: VideoCheck = { ok: true };

function refuse(problem: string): VideoCheck {
  return { ok: false, problem };
}

/** What the browser knows about a chosen file before it reads the picture. */
export interface VideoFileInfo {
  name: string;
  type: string;
  size: number;
}

/** The size of the picture as a viewer sees it, once the browser has read the video. */
export interface VideoSize {
  width: number;
  height: number;
}

/** Checks the file itself: not empty, not too big, and an MP4. Same order as the server: size first, then the type. */
export function checkVideoFile(file: VideoFileInfo): VideoCheck {
  if (file.size <= 0) return refuse('This file is empty. Choose a video file.');
  if (file.size > KIOSK_VIDEO_MAX_BYTES) {
    const megabytes = (file.size / MEGABYTE).toFixed(1);
    return refuse(`This video is ${megabytes} MB. The limit is ${KIOSK_VIDEO_MAX_BYTES / MEGABYTE} MB.`);
  }
  const isQuickTime = file.type === 'video/quicktime' || (file.type === '' && /\.mov$/i.test(file.name));
  if (isQuickTime) return refuse('This file is a QuickTime movie, not an MP4. Export it as MP4 (H.264) and try again.');
  // Some browsers give no type for a file; its name then has to say .mp4.
  const isMp4 = file.type === 'video/mp4' || (file.type === '' && /\.mp4$/i.test(file.name));
  if (!isMp4) return refuse('This file is not an MP4 video. Export it as MP4 (H.264) and try again.');
  return OK;
}

/** Checks the picture size: taller than wide, and at least 720 pixels wide. Same order as the server. */
export function checkVideoSize(size: VideoSize): VideoCheck {
  const { width, height } = size;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return refuse("This video's size could not be read. The file may be damaged. Export it again and try once more.");
  }
  if (height <= width) {
    return refuse(`This video is ${width}×${height}, which is not portrait. The kiosk screen is portrait, so the video must be taller than it is wide.`);
  }
  if (width < KIOSK_VIDEO_MIN_WIDTH) {
    return refuse(`This video is ${width} pixels wide. It must be at least ${KIOSK_VIDEO_MIN_WIDTH} pixels wide so it stays sharp on the kiosk screen.`);
  }
  return OK;
}

export interface VideoCrop {
  /** Which edges are cut off: none, the left and right, or the top and bottom. */
  edge: 'none' | 'sides' | 'top-and-bottom';
  /** The share of the picture that is cut off in total, as a whole number from 0 to 100. */
  percent: number;
}

const NOT_CROPPED: VideoCrop = { edge: 'none', percent: 0 };
const SCREEN_RATIO = KIOSK_SCREEN_WIDTH / KIOSK_SCREEN_HEIGHT;

/**
 * The video is scaled up until it fills the whole screen, and whatever sticks out is cut off. A video wider than the
 * screen loses its left and right; a taller one loses its top and bottom. For a size that passed checkVideoSize.
 */
export function cropForKioskScreen(size: VideoSize): VideoCrop {
  if (!Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) return NOT_CROPPED;
  const videoRatio = size.width / size.height;
  const widerThanScreen = videoRatio > SCREEN_RATIO;
  const cut = widerThanScreen ? 1 - SCREEN_RATIO / videoRatio : 1 - videoRatio / SCREEN_RATIO;
  const percent = Math.round(cut * 100);
  if (percent === 0) return NOT_CROPPED;
  return { edge: widerThanScreen ? 'sides' : 'top-and-bottom', percent };
}

/** The crop in plain words, for under the preview. */
export function describeCrop(crop: VideoCrop): string {
  if (crop.edge === 'none') return 'The whole picture fits the screen. Nothing is cut off.';
  const where = crop.edge === 'sides' ? 'the left and the right' : 'the top and the bottom';
  return `About ${crop.percent}% of the picture is cut off, split between ${where}.`;
}
