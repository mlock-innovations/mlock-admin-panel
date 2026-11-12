import type { VideoSize } from './kiosk-video';

// The steps of the kiosk video panel. Every change goes through videoPanelReducer, which accepts an event only in the
// steps where it makes sense and otherwise leaves things as they are. That is what stops a late answer for an old file,
// or a progress report after Cancel, from putting the panel in a wrong step.

export type VideoPanelState =
  /** Nothing chosen. `notice` is the result of the last upload or removal, if there is one to show. */
  | { phase: 'idle'; notice: string | null }
  /** A file was chosen and is being read. `id` tells this choice apart from an older one. */
  | { phase: 'checking'; id: number; fileName: string }
  | { phase: 'refused'; fileName: string; problem: string }
  /** The file passed every check and can be uploaded. */
  | { phase: 'ready'; file: File; size: VideoSize }
  | { phase: 'uploading'; file: File; size: VideoSize; percent: number }
  /** The upload failed. The file is kept so it can be tried again. */
  | { phase: 'failed'; file: File; size: VideoSize; problem: string }
  | { phase: 'removing' }
  | { phase: 'remove-failed'; problem: string };

export type VideoPanelAction =
  | { type: 'file-chosen'; id: number; fileName: string }
  | { type: 'refused'; id: number; problem: string }
  | { type: 'accepted'; id: number; file: File; size: VideoSize }
  | { type: 'upload-started' }
  | { type: 'progress'; percent: number }
  | { type: 'upload-failed'; problem: string }
  | { type: 'upload-cancelled' }
  | { type: 'uploaded'; notice: string }
  | { type: 'discarded' }
  | { type: 'remove-started' }
  | { type: 'removed'; notice: string }
  | { type: 'remove-failed'; problem: string };

export const initialVideoPanelState: VideoPanelState = { phase: 'idle', notice: null };

const IDLE: VideoPanelState = { phase: 'idle', notice: null };

/** A whole percent from 0 to 100. Anything that is not a number counts as 0. */
function wholePercent(percent: number): number {
  if (!Number.isFinite(percent)) return 0;
  return Math.min(100, Math.max(0, Math.round(percent)));
}

export function videoPanelReducer(state: VideoPanelState, action: VideoPanelAction): VideoPanelState {
  switch (action.type) {
    case 'file-chosen':
      // A new file cannot replace one that is being uploaded or a removal that is running. Cancel comes first.
      if (state.phase === 'uploading' || state.phase === 'removing') return state;
      return { phase: 'checking', id: action.id, fileName: action.fileName };

    case 'accepted':
      if (state.phase !== 'checking' || state.id !== action.id) return state;
      return { phase: 'ready', file: action.file, size: action.size };

    case 'refused':
      if (state.phase !== 'checking' || state.id !== action.id) return state;
      return { phase: 'refused', fileName: state.fileName, problem: action.problem };

    case 'upload-started':
      if (state.phase !== 'ready' && state.phase !== 'failed') return state;
      return { phase: 'uploading', file: state.file, size: state.size, percent: 0 };

    case 'progress':
      if (state.phase !== 'uploading') return state;
      return { ...state, percent: wholePercent(action.percent) };

    case 'upload-failed':
      if (state.phase !== 'uploading') return state;
      return { phase: 'failed', file: state.file, size: state.size, problem: action.problem };

    case 'upload-cancelled':
      if (state.phase !== 'uploading') return state;
      return { phase: 'ready', file: state.file, size: state.size };

    case 'uploaded':
      if (state.phase !== 'uploading') return state;
      return { phase: 'idle', notice: action.notice };

    case 'discarded':
      if (state.phase === 'checking' || state.phase === 'refused' || state.phase === 'ready' || state.phase === 'failed' || state.phase === 'remove-failed') {
        return IDLE;
      }
      return state;

    case 'remove-started':
      if (state.phase !== 'idle' && state.phase !== 'remove-failed') return state;
      return { phase: 'removing' };

    case 'removed':
      if (state.phase !== 'removing') return state;
      return { phase: 'idle', notice: action.notice };

    case 'remove-failed':
      if (state.phase !== 'removing') return state;
      return { phase: 'remove-failed', problem: action.problem };
  }
}

/** What the progress bar says. The bar only measures the file reaching the panel, so at 100% the server still has work to do. */
export function uploadStatusText(percent: number): string {
  return percent >= 100 ? 'Checking and saving\u2026' : `Uploading\u2026 ${percent}%`;
}
