import { describe, expect, it } from 'vitest';
import { describeUploadFailure, describeVideoSummary, formatMegabytes } from '@/features/kiosk/lib/kiosk-video-text';

// The words the admin sees about the video: its size, and what to do when the upload fails.

const MB = 1024 * 1024;

describe('formatMegabytes', () => {
  it('shows a size in megabytes with one decimal', () => {
    expect(formatMegabytes(0)).toBe('0.0 MB');
    expect(formatMegabytes(MB)).toBe('1.0 MB');
    expect(formatMegabytes(12.34 * MB)).toBe('12.3 MB');
    expect(formatMegabytes(50 * MB)).toBe('50.0 MB');
  });
});

describe('describeVideoSummary', () => {
  it('shows the picture size and the file size', () => {
    expect(describeVideoSummary({ width: 1080, height: 1920, bytes: Math.round(12.34 * MB) })).toBe('1080×1920, 12.3 MB');
  });
});

describe('describeUploadFailure', () => {
  it("uses the server's own words when it sent some", () => {
    const message = 'This video uses the vp09 codec. Export it as MP4 with H.264 video, which the kiosk plays smoothly.';
    expect(describeUploadFailure(422, message)).toBe(message);
    expect(describeUploadFailure(502, 'The video could not be stored. Try again.')).toBe('The video could not be stored. Try again.');
  });

  it('ignores a server message that is empty or only spaces', () => {
    expect(describeUploadFailure(500, '   ')).toBe('The server had a problem saving the video. Try again in a moment.');
    expect(describeUploadFailure(500, '')).toBe('The server had a problem saving the video. Try again in a moment.');
  });

  it('says the video is too large when a server in the middle refused it without a message', () => {
    expect(describeUploadFailure(413, undefined)).toBe('The server refused this video because it is too large. The limit is 50 MB.');
  });

  it('prefers the real message on a 413 when there is one', () => {
    expect(describeUploadFailure(413, 'This video is over the 50 MB limit.')).toBe('This video is over the 50 MB limit.');
  });

  it('says the connection failed when the server could not be reached', () => {
    expect(describeUploadFailure(0, undefined)).toBe('The upload could not reach the server. Check your connection and try again.');
  });

  it('says there is no permission', () => {
    expect(describeUploadFailure(403, undefined)).toBe('You do not have permission to change the kiosk video.');
  });

  it('says the server had a problem for a server error without a message', () => {
    expect(describeUploadFailure(500, undefined)).toBe('The server had a problem saving the video. Try again in a moment.');
    expect(describeUploadFailure(503, undefined)).toBe('The server had a problem saving the video. Try again in a moment.');
  });

  it('names the status for anything else', () => {
    expect(describeUploadFailure(418, undefined)).toBe('The upload failed (418). Try again.');
  });
});
