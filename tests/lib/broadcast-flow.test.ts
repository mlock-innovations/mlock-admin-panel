import { describe, expect, it } from 'vitest';
import {
  canSend,
  createFlowState,
  flowReducer,
  type FlowAction,
  type FlowState,
} from '../../features/notifications/lib/broadcast-flow';
import { EMPTY_BROADCAST_FORM, type BroadcastFormValues } from '../../features/notifications/lib/broadcast-form';
import type { BroadcastResult } from '../../features/notifications/lib/broadcast-result';

const VALID: BroadcastFormValues = { ...EMPTY_BROADCAST_FORM, title: 'Hello', body: 'World' };

function run(state: FlowState, ...actions: FlowAction[]): FlowState {
  return actions.reduce(flowReducer, state);
}

function atConfirm(values: BroadcastFormValues = VALID): FlowState {
  return run(createFlowState(values), { type: 'review' });
}

const RESULT: BroadcastResult = { channel: 'push', audience: 'all', recipients: 3, attempted: 3, failed: 0 };

describe('createFlowState', () => {
  it('starts on the edit step with the given values and nothing else set', () => {
    const state = createFlowState(VALID);
    expect(state.step).toBe('edit');
    expect(state.values).toEqual(VALID);
    expect(state.errors).toEqual({});
    expect(state.reach).toBeNull();
    expect(state.reachStatus).toBe('idle');
    expect(state.sendError).toBeNull();
    expect(state.result).toBeNull();
    expect(state.acknowledged).toBe(false);
  });
});

describe('edit and review', () => {
  it('updates values on edit', () => {
    const state = run(createFlowState(VALID), { type: 'edit', patch: { title: 'New' } });
    expect(state.values.title).toBe('New');
    expect(state.values.body).toBe('World');
  });

  it('stays on edit and shows errors when the form is invalid', () => {
    const state = run(createFlowState(EMPTY_BROADCAST_FORM), { type: 'review' });
    expect(state.step).toBe('edit');
    expect(state.errors.title).toBe('Enter a title.');
    expect(state.errors.body).toBe('Enter the message.');
  });

  it('moves to confirm and starts loading the reach when valid', () => {
    const state = atConfirm();
    expect(state.step).toBe('confirm');
    expect(state.errors).toEqual({});
    expect(state.reachStatus).toBe('loading');
    expect(state.reach).toBeNull();
  });

  it('clears an error when the field is edited again', () => {
    const invalid = run(createFlowState(EMPTY_BROADCAST_FORM), { type: 'review' });
    const fixed = run(invalid, { type: 'edit', patch: { title: 'Hi' } });
    expect(fixed.errors.title).toBeUndefined();
    expect(fixed.errors.body).toBe('Enter the message.');
  });

  it('requires at least one person for the specific audience', () => {
    const state = run(createFlowState({ ...VALID, audience: 'specific' }), { type: 'review' });
    expect(state.step).toBe('edit');
    expect(state.errors.users).toBe('Choose at least one person.');
  });
});

describe('reach loading', () => {
  it('stores the reach when it arrives on the confirm step', () => {
    const state = run(atConfirm(), { type: 'reachLoaded', reach: 412 });
    expect(state.reach).toBe(412);
    expect(state.reachStatus).toBe('ready');
  });

  it('stores a failure message when the reach cannot be worked out', () => {
    const state = run(atConfirm(), { type: 'reachFailed', message: 'Could not reach the server.' });
    expect(state.reach).toBeNull();
    expect(state.reachStatus).toBe('failed');
    expect(state.reachError).toBe('Could not reach the server.');
  });

  it('ignores a reach that arrives after the user went back to edit', () => {
    const state = run(atConfirm(), { type: 'back' }, { type: 'reachLoaded', reach: 99 });
    expect(state.step).toBe('edit');
    expect(state.reach).toBeNull();
  });

  it('forgets the old reach when the user goes back and reviews again', () => {
    const state = run(atConfirm(), { type: 'reachLoaded', reach: 5 }, { type: 'back' }, { type: 'review' });
    expect(state.step).toBe('confirm');
    expect(state.reach).toBeNull();
    expect(state.reachStatus).toBe('loading');
  });
});

describe('canSend', () => {
  it('is false until the reach is known', () => {
    expect(canSend(atConfirm())).toBe(false);
  });

  it('is true for a non-empty targeted audience', () => {
    const state = run(atConfirm({ ...VALID, audience: 'active_bookings' }), { type: 'reachLoaded', reach: 4 });
    expect(canSend(state)).toBe(true);
  });

  it('is false when nobody would receive it', () => {
    const state = run(atConfirm({ ...VALID, audience: 'active_bookings' }), { type: 'reachLoaded', reach: 0 });
    expect(canSend(state)).toBe(false);
  });

  it('needs the checkbox for the all-users audience', () => {
    const loaded = run(atConfirm(), { type: 'reachLoaded', reach: 412 });
    expect(canSend(loaded)).toBe(false);
    expect(canSend(run(loaded, { type: 'acknowledge', value: true }))).toBe(true);
    expect(canSend(run(loaded, { type: 'acknowledge', value: true }, { type: 'acknowledge', value: false }))).toBe(false);
  });

  it('is false on the edit step', () => {
    expect(canSend(createFlowState(VALID))).toBe(false);
  });
});

describe('sending', () => {
  function ready(): FlowState {
    return run(atConfirm(), { type: 'reachLoaded', reach: 3 }, { type: 'acknowledge', value: true });
  }

  it('moves to sending when allowed', () => {
    expect(run(ready(), { type: 'sendStarted' }).step).toBe('sending');
  });

  it('ignores sendStarted when not allowed', () => {
    const blocked = run(atConfirm(), { type: 'reachLoaded', reach: 3 }, { type: 'sendStarted' });
    expect(blocked.step).toBe('confirm');
  });

  it('ignores a second click while already sending', () => {
    const once = run(ready(), { type: 'sendStarted' });
    const twice = run(once, { type: 'sendStarted' });
    expect(twice).toBe(once);
  });

  it('shows the result when the send succeeds', () => {
    const state = run(ready(), { type: 'sendStarted' }, { type: 'sendSucceeded', result: RESULT });
    expect(state.step).toBe('done');
    expect(state.result).toEqual(RESULT);
  });

  it('returns to confirm with the real message when the send fails, keeping the form', () => {
    const state = run(ready(), { type: 'sendStarted' }, { type: 'sendFailed', message: 'Not allowed.' });
    expect(state.step).toBe('confirm');
    expect(state.sendError).toBe('Not allowed.');
    expect(state.values).toEqual(VALID);
    expect(state.reach).toBe(3);
  });

  it('clears the previous send error when sending starts again', () => {
    const failed = run(ready(), { type: 'sendStarted' }, { type: 'sendFailed', message: 'Boom.' });
    const retry = run(failed, { type: 'sendStarted' });
    expect(retry.step).toBe('sending');
    expect(retry.sendError).toBeNull();
  });

  it('cannot go back while a send is in progress', () => {
    const sending = run(ready(), { type: 'sendStarted' });
    expect(run(sending, { type: 'back' }).step).toBe('sending');
  });
});

describe('editing resets the confirmation', () => {
  it('drops the checkbox when the form changes', () => {
    const state = run(
      atConfirm(),
      { type: 'acknowledge', value: true },
      { type: 'back' },
      { type: 'edit', patch: { title: 'Changed' } },
    );
    expect(state.acknowledged).toBe(false);
  });
});

describe('reset', () => {
  it('starts again from new values', () => {
    const done = run(atConfirm(), { type: 'reachLoaded', reach: 3 }, { type: 'acknowledge', value: true }, { type: 'sendStarted' }, { type: 'sendSucceeded', result: RESULT });
    const fresh = run(done, { type: 'reset', values: EMPTY_BROADCAST_FORM });
    expect(fresh).toEqual(createFlowState(EMPTY_BROADCAST_FORM));
  });
});

const STATION = { id: 'st-1', name: 'Vijay Nagar', city: 'Indore', label: 'Vijay Nagar, Indore' };

describe('station audience', () => {
  it('needs a station and says so', () => {
    const state = run(createFlowState({ ...VALID, audience: 'station_bookings' }), { type: 'review' });
    expect(state.step).toBe('edit');
    expect(state.errors.station).toBe('Choose a station.');
  });

  it('clears the error once a station is chosen, and then moves on to confirm', () => {
    const blocked = run(createFlowState({ ...VALID, audience: 'station_bookings' }), { type: 'review' });
    const chosen = run(blocked, { type: 'edit', patch: { station: STATION } });
    expect(chosen.errors.station).toBeUndefined();
    expect(run(chosen, { type: 'review' }).step).toBe('confirm');
  });

  it('clears a stale station error when the audience changes', () => {
    const blocked = run(createFlowState({ ...VALID, audience: 'station_bookings' }), { type: 'review' });
    const switched = run(blocked, { type: 'edit', patch: { audience: 'all' } });
    expect(switched.errors.station).toBeUndefined();
  });

  it('keeps the chosen station through confirm and back', () => {
    const state = run(createFlowState({ ...VALID, audience: 'station_bookings', station: STATION }), { type: 'review' }, { type: 'back' });
    expect(state.step).toBe('edit');
    expect(state.values.station).toEqual(STATION);
  });
});
