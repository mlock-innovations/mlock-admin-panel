import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startDevicesPolling } from '@/features/kiosk/lib/kiosk-devices-poller';
import type { KioskDevicesResult } from '@/features/kiosk/types/kiosk.types';

// The repeating question "which kiosks have restarted?". The clock is fake, so the test moves time forward by hand.

const INTERVAL = 15_000;
const OK: KioskDevicesResult = { kind: 'ok', devices: [], restartNumber: 1, summary: { total: 0, restarted: 0, waiting: 0, notReporting: 0 } };
const FAILED: KioskDevicesResult = { kind: 'failed', message: 'down' };
const NO_ACCESS: KioskDevicesResult = { kind: 'no-access' };

type Load = () => Promise<KioskDevicesResult>;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

/** Lets the test's pending promises finish. */
async function settle(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0);
}

/** A load that stays open until the test finishes it, so the test decides how slow the server is. */
function slowLoads() {
  const waiting: Array<(result: KioskDevicesResult) => void> = [];
  const load = vi.fn<Load>(
    () =>
      new Promise<KioskDevicesResult>((resolve) => {
        waiting.push(resolve);
      }),
  );
  function finish(result: KioskDevicesResult = OK): void {
    const next = waiting.shift();
    if (next === undefined) throw new Error('No load is waiting to finish');
    next(result);
  }
  return { load, finish };
}

describe('asking which kiosks have restarted, again and again', () => {
  it('loads once straight away and passes the answer on', async () => {
    const load = vi.fn<Load>().mockResolvedValue(OK);
    const onResult = vi.fn<(result: KioskDevicesResult) => void>();

    startDevicesPolling({ load, onResult, intervalMs: INTERVAL });
    await settle();

    expect(load).toHaveBeenCalledTimes(1);
    expect(onResult.mock.calls).toEqual([[OK]]);
  });

  it('asks again after the interval, and not before', async () => {
    const load = vi.fn<Load>().mockResolvedValue(OK);
    startDevicesPolling({ load, onResult: vi.fn(), intervalMs: INTERVAL });
    await settle();

    await vi.advanceTimersByTimeAsync(INTERVAL - 1);
    expect(load).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('never has two requests open at once, however slow the server is', async () => {
    const { load, finish } = slowLoads();
    startDevicesPolling({ load, onResult: vi.fn(), intervalMs: INTERVAL });

    await vi.advanceTimersByTimeAsync(3 * INTERVAL);
    expect(load).toHaveBeenCalledTimes(1);

    finish();
    await settle();
    await vi.advanceTimersByTimeAsync(INTERVAL - 1);
    expect(load).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('loads straight away on refresh and starts the wait again', async () => {
    const load = vi.fn<Load>().mockResolvedValue(OK);
    const poller = startDevicesPolling({ load, onResult: vi.fn(), intervalMs: INTERVAL });
    await settle();
    await vi.advanceTimersByTimeAsync(5_000);

    poller.refresh();
    await settle();
    expect(load).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(INTERVAL - 1);
    expect(load).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('runs exactly one more load after the current one when refreshed during a load', async () => {
    const { load, finish } = slowLoads();
    const poller = startDevicesPolling({ load, onResult: vi.fn(), intervalMs: INTERVAL });

    poller.refresh();
    poller.refresh();
    expect(load).toHaveBeenCalledTimes(1);

    finish();
    await settle();
    expect(load).toHaveBeenCalledTimes(2);

    finish();
    await settle();
    expect(load).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(INTERVAL);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('asks no more after it is stopped', async () => {
    const load = vi.fn<Load>().mockResolvedValue(OK);
    const poller = startDevicesPolling({ load, onResult: vi.fn(), intervalMs: INTERVAL });
    await settle();

    poller.stop();
    await vi.advanceTimersByTimeAsync(5 * INTERVAL);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('drops an answer that arrives after it was stopped', async () => {
    const { load, finish } = slowLoads();
    const onResult = vi.fn<(result: KioskDevicesResult) => void>();
    const poller = startDevicesPolling({ load, onResult, intervalMs: INTERVAL });

    poller.stop();
    finish(OK);
    await settle();
    await vi.advanceTimersByTimeAsync(5 * INTERVAL);

    expect(onResult).not.toHaveBeenCalled();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('does nothing when refreshed after it was stopped', async () => {
    const load = vi.fn<Load>().mockResolvedValue(OK);
    const poller = startDevicesPolling({ load, onResult: vi.fn(), intervalMs: INTERVAL });
    await settle();
    poller.stop();

    poller.refresh();
    await settle();

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('stops asking for good once the admin has no access', async () => {
    const load = vi.fn<Load>().mockResolvedValue(NO_ACCESS);
    const onResult = vi.fn<(result: KioskDevicesResult) => void>();

    startDevicesPolling({ load, onResult, intervalMs: INTERVAL });
    await settle();
    await vi.advanceTimersByTimeAsync(10 * INTERVAL);

    expect(load).toHaveBeenCalledTimes(1);
    expect(onResult.mock.calls).toEqual([[NO_ACCESS]]);
  });

  it('does not ask again on refresh once the admin has no access', async () => {
    const load = vi.fn<Load>().mockResolvedValue(NO_ACCESS);
    const poller = startDevicesPolling({ load, onResult: vi.fn(), intervalMs: INTERVAL });
    await settle();

    poller.refresh();
    await settle();

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('keeps asking after a failed answer', async () => {
    const load = vi.fn<Load>().mockResolvedValueOnce(FAILED).mockResolvedValueOnce(OK);
    const onResult = vi.fn<(result: KioskDevicesResult) => void>();

    startDevicesPolling({ load, onResult, intervalMs: INTERVAL });
    await settle();
    await vi.advanceTimersByTimeAsync(INTERVAL);

    expect(load).toHaveBeenCalledTimes(2);
    expect(onResult.mock.calls).toEqual([[FAILED], [OK]]);
  });

  it('reports a load that throws as a failure and goes on asking', async () => {
    const load = vi.fn<Load>().mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(OK);
    const onResult = vi.fn<(result: KioskDevicesResult) => void>();

    startDevicesPolling({ load, onResult, intervalMs: INTERVAL });
    await settle();
    expect(onResult.mock.calls).toEqual([[{ kind: 'failed', message: 'Could not load the kiosk list.' }]]);

    await vi.advanceTimersByTimeAsync(INTERVAL);
    expect(onResult.mock.calls[1]).toEqual([OK]);
  });
});
