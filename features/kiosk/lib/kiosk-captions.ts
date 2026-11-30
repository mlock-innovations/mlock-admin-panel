import type { KioskIdleMode, KioskIdleVideo } from '../types/kiosk.types';
import { describeVideoSummary } from './kiosk-video-text';

/** The small line under "Idle screen shows" in the stat strip at the top of the Kiosk page. */
export function idleStyleCaption(mode: KioskIdleMode, messageCount: number, video: KioskIdleVideo | null): string {
  if (mode === 'messages') return messageCount === 1 ? '1 message' : `${messageCount} messages`;
  if (mode === 'video') return video === null ? 'No video uploaded yet' : describeVideoSummary(video);
  return 'Built-in style';
}
