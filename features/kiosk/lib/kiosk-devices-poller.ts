import type { KioskDevicesResult } from '../types/kiosk.types';

// Asks "which kiosks have restarted?" again and again while the Kiosk page is open.
// The next question is timed from the moment the last answer arrived, never from a fixed clock, so two questions are
// never open at once however slow the server is.

export interface DevicesPollerOptions {
  load: () => Promise<KioskDevicesResult>;
  onResult: (result: KioskDevicesResult) => void;
  intervalMs: number;
}

export interface DevicesPoller {
  /** Asks now (or straight after the question that is open), then starts the wait again. */
  refresh: () => void;
  /** Ends it for good. An answer that arrives later is dropped. */
  stop: () => void;
}

const LOAD_FAILED: KioskDevicesResult = { kind: 'failed', message: 'Could not load the kiosk list.' };

export function startDevicesPolling(options: DevicesPollerOptions): DevicesPoller {
  const { load, onResult, intervalMs } = options;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let loading = false;
  // A refresh arrived while a question was open: that answer may be older than the refresh, so ask once more.
  let askAgain = false;
  // Stopped by the screen, or the admin may not see the list: nothing more is asked and nothing more is delivered.
  let finished = false;

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  async function run(): Promise<void> {
    clearTimer();
    loading = true;
    askAgain = false;
    let result: KioskDevicesResult;
    try {
      result = await load();
    } catch {
      result = LOAD_FAILED;
    }
    loading = false;
    if (finished) return;

    onResult(result);
    if (result.kind === 'no-access') {
      finished = true;
      return;
    }
    if (askAgain) {
      void run();
      return;
    }
    timer = setTimeout(() => {
      timer = null;
      void run();
    }, intervalMs);
  }

  void run();

  return {
    refresh: () => {
      if (finished) return;
      if (loading) {
        askAgain = true;
        return;
      }
      void run();
    },
    stop: () => {
      finished = true;
      clearTimer();
    },
  };
}
