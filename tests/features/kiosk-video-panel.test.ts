import { describe, expect, it } from 'vitest';
import {
  initialVideoPanelState,
  uploadStatusText,
  videoPanelReducer,
  type VideoPanelAction,
  type VideoPanelState,
} from '@/features/kiosk/lib/kiosk-video-panel';

// The upload panel's steps, one rule at a time. Every change to the panel goes through this one function, so
// a late answer for an old file, or a progress report after Cancel, can never put the panel in a wrong state.

const file = new File([new Uint8Array(16)], 'idle.mp4', { type: 'video/mp4' });
const size = { width: 1080, height: 1920 };

const choose = (id: number): VideoPanelAction => ({ type: 'file-chosen', id, fileName: 'idle.mp4' });
const accept = (id: number): VideoPanelAction => ({ type: 'accepted', id, file, size });
const refuse = (id: number): VideoPanelAction => ({ type: 'refused', id, problem: 'This file is empty. Choose a video file.' });
const start: VideoPanelAction = { type: 'upload-started' };
const fail: VideoPanelAction = { type: 'upload-failed', problem: 'The upload could not reach the server. Check your connection and try again.' };
const progress = (percent: number): VideoPanelAction => ({ type: 'progress', percent });

function run(...actions: VideoPanelAction[]): VideoPanelState {
  return actions.reduce(videoPanelReducer, initialVideoPanelState);
}

describe('the start', () => {
  it('is idle with nothing to say', () => {
    expect(initialVideoPanelState).toEqual({ phase: 'idle', notice: null });
  });
});

describe('choosing a file', () => {
  it('starts checking it', () => {
    expect(run(choose(1))).toEqual({ phase: 'checking', id: 1, fileName: 'idle.mp4' });
  });

  it('is ready to upload once the file passed the checks', () => {
    expect(run(choose(1), accept(1))).toEqual({ phase: 'ready', file, size });
  });

  it('shows the problem when the file was refused', () => {
    expect(run(choose(1), refuse(1))).toEqual({ phase: 'refused', fileName: 'idle.mp4', problem: 'This file is empty. Choose a video file.' });
  });

  it('ignores the answer for an older choice', () => {
    const state = run(choose(1), choose(2), accept(1));
    expect(state).toEqual({ phase: 'checking', id: 2, fileName: 'idle.mp4' });
    expect(videoPanelReducer(state, accept(2))).toEqual({ phase: 'ready', file, size });
    expect(run(choose(1), choose(2), refuse(1))).toEqual({ phase: 'checking', id: 2, fileName: 'idle.mp4' });
  });

  it('ignores an answer that arrives after the choice was dropped', () => {
    expect(run(choose(1), { type: 'discarded' }, accept(1))).toEqual({ phase: 'idle', notice: null });
    expect(run(choose(1), { type: 'discarded' }, refuse(1))).toEqual({ phase: 'idle', notice: null });
  });

  it('allows choosing another file from ready, refused and failed', () => {
    expect(run(choose(1), accept(1), choose(2)).phase).toBe('checking');
    expect(run(choose(1), refuse(1), choose(2)).phase).toBe('checking');
    expect(run(choose(1), accept(1), start, fail, choose(2)).phase).toBe('checking');
  });

  it('is not allowed while an upload or a removal is running', () => {
    expect(run(choose(1), accept(1), start, choose(2)).phase).toBe('uploading');
    expect(run({ type: 'remove-started' }, choose(2)).phase).toBe('removing');
  });
});

describe('uploading', () => {
  it('starts from a file that is ready, at 0 percent', () => {
    expect(run(choose(1), accept(1), start)).toEqual({ phase: 'uploading', file, size, percent: 0 });
  });

  it('shows progress as a whole percent between 0 and 100', () => {
    expect(run(choose(1), accept(1), start, progress(42.6))).toMatchObject({ phase: 'uploading', percent: 43 });
    expect(run(choose(1), accept(1), start, progress(150))).toMatchObject({ percent: 100 });
    expect(run(choose(1), accept(1), start, progress(-5))).toMatchObject({ percent: 0 });
  });

  it('ignores progress when nothing is uploading', () => {
    expect(run(progress(50))).toEqual({ phase: 'idle', notice: null });
    expect(run(choose(1), accept(1), progress(50))).toEqual({ phase: 'ready', file, size });
  });

  it('goes back to idle with a notice once the video is saved', () => {
    expect(run(choose(1), accept(1), start, { type: 'uploaded', notice: 'Video saved.' })).toEqual({ phase: 'idle', notice: 'Video saved.' });
  });

  it('keeps the file after a failure, so it can be tried again', () => {
    const failed = run(choose(1), accept(1), start, fail);
    expect(failed).toEqual({ phase: 'failed', file, size, problem: 'The upload could not reach the server. Check your connection and try again.' });
    expect(videoPanelReducer(failed, start)).toEqual({ phase: 'uploading', file, size, percent: 0 });
  });

  it('goes back to ready with the same file when cancelled', () => {
    expect(run(choose(1), accept(1), start, progress(60), { type: 'upload-cancelled' })).toEqual({ phase: 'ready', file, size });
  });

  it('does not start from anywhere except ready or failed', () => {
    expect(run(start)).toEqual({ phase: 'idle', notice: null });
    expect(run(choose(1), start).phase).toBe('checking');
  });

  it('cannot be dropped or replaced while it runs, only cancelled', () => {
    expect(run(choose(1), accept(1), start, { type: 'discarded' }).phase).toBe('uploading');
    expect(run({ type: 'remove-started' }, { type: 'discarded' }).phase).toBe('removing');
  });
});

describe('dropping the chosen file', () => {
  it('goes back to idle from checking, refused, ready and failed', () => {
    const states = [run(choose(1)), run(choose(1), refuse(1)), run(choose(1), accept(1)), run(choose(1), accept(1), start, fail)];
    for (const state of states) {
      expect(videoPanelReducer(state, { type: 'discarded' })).toEqual({ phase: 'idle', notice: null });
    }
  });
});

describe('removing the saved video', () => {
  it('goes through removing and back to idle with a notice', () => {
    expect(run({ type: 'remove-started' })).toEqual({ phase: 'removing' });
    expect(run({ type: 'remove-started' }, { type: 'removed', notice: 'Video removed.' })).toEqual({ phase: 'idle', notice: 'Video removed.' });
  });

  it('shows the problem when it fails, and can be tried again', () => {
    const failed = run({ type: 'remove-started' }, { type: 'remove-failed', problem: 'There is no video to remove' });
    expect(failed).toEqual({ phase: 'remove-failed', problem: 'There is no video to remove' });
    expect(videoPanelReducer(failed, { type: 'remove-started' })).toEqual({ phase: 'removing' });
  });

  it('does not start while a file is waiting to be uploaded or is uploading', () => {
    expect(run(choose(1), accept(1), { type: 'remove-started' }).phase).toBe('ready');
    expect(run(choose(1), accept(1), start, { type: 'remove-started' }).phase).toBe('uploading');
  });
});

describe('uploadStatusText', () => {
  it('shows the percent, and says what happens after the file has been sent', () => {
    expect(uploadStatusText(0)).toBe('Uploading\u2026 0%');
    expect(uploadStatusText(42)).toBe('Uploading\u2026 42%');
    expect(uploadStatusText(99)).toBe('Uploading\u2026 99%');
    expect(uploadStatusText(100)).toBe('Checking and saving\u2026');
  });
});
