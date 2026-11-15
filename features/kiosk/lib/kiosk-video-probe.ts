import type { VideoSize } from './kiosk-video';

// Works out how big a chosen video's picture is by loading its first bytes into a video element that is never shown.
// It only runs in a browser, so the decisions about the size live in kiosk-video.ts, where they are tested.

const UNREADABLE = 'This browser could not read the video. The file may be damaged, or use a format the browser cannot play. Export it as MP4 (H.264) and try again.';

/** The size of the picture as a viewer sees it. Rejects, with a sentence for the admin, when the file cannot be read in time. */
export function readVideoSize(url: string, timeoutMs = 15_000): Promise<VideoSize> {
  return new Promise<VideoSize>((resolve, reject) => {
    const video = document.createElement('video');
    const timer = window.setTimeout(() => finish(() => reject(new Error(UNREADABLE))), timeoutMs);

    function finish(settle: () => void): void {
      window.clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      video.removeAttribute('src');
      video.load();
      settle();
    }

    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => {
      // The size is read before finish() empties the element. Afterwards it would read 0 by 0.
      const size: VideoSize = { width: video.videoWidth, height: video.videoHeight };
      finish(() => resolve(size));
    };
    video.onerror = () => finish(() => reject(new Error(UNREADABLE)));
    video.src = url;
  });
}
