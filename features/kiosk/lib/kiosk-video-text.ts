import { KIOSK_VIDEO_MAX_BYTES } from './kiosk-video';

// The words the admin sees about the kiosk video: its size, and what to do when an upload fails.

const MEGABYTE = 1024 * 1024;

/** 12.34 MB worth of bytes becomes "12.3 MB". */
export function formatMegabytes(bytes: number): string {
  return `${(bytes / MEGABYTE).toFixed(1)} MB`;
}

/** "1080×1920, 12.3 MB": the picture size and the file size on one line. */
export function describeVideoSummary(video: { width: number; height: number; bytes: number }): string {
  return `${video.width}×${video.height}, ${formatMegabytes(video.bytes)}`;
}

/**
 * One plain sentence for a failed upload. The server's own message wins when it sent one, because it knows the exact
 * reason (for example the codec). Without one, the status says what kind of failure it was. Status 0 means the request
 * never got an answer at all.
 */
export function describeUploadFailure(status: number, serverMessage: string | undefined): string {
  if (status === 0) return 'The upload could not reach the server. Check your connection and try again.';
  const said = serverMessage?.trim();
  if (said !== undefined && said !== '') return said;
  if (status === 413) return `The server refused this video because it is too large. The limit is ${KIOSK_VIDEO_MAX_BYTES / MEGABYTE} MB.`;
  if (status === 403) return 'You do not have permission to change the kiosk video.';
  if (status >= 500) return 'The server had a problem saving the video. Try again in a moment.';
  return `The upload failed (${status}). Try again.`;
}
