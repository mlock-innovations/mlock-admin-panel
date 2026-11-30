'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import { previewBroadcast, sendBroadcast } from '../api/broadcast.api';
import { canSend, createFlowState, flowReducer, type FlowState } from '../lib/broadcast-flow';
import { buildBroadcastPayload, type BroadcastFormValues } from '../lib/broadcast-form';

export interface UseBroadcast {
  state: FlowState;
  canSend: boolean;
  edit: (patch: Partial<BroadcastFormValues>) => void;
  review: () => void;
  back: () => void;
  acknowledge: (value: boolean) => void;
  send: () => Promise<void>;
  reset: (values: BroadcastFormValues) => void;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function useBroadcast(initialValues: BroadcastFormValues): UseBroadcast {
  const [state, dispatch] = useReducer(flowReducer, initialValues, createFlowState);
  const inFlight = useRef(false);

  // When the confirm step opens, ask the server how many people this reaches.
  useEffect(() => {
    if (state.step !== 'confirm' || state.reachStatus !== 'loading') return;
    let cancelled = false;
    previewBroadcast(buildBroadcastPayload(state.values))
      .then((reach) => {
        if (!cancelled) dispatch({ type: 'reachLoaded', reach });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          dispatch({ type: 'reachFailed', message: messageOf(error, 'Could not work out who this would reach.') });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [state.step, state.reachStatus, state.values]);

  const allowed = canSend(state);

  const send = useCallback(async (): Promise<void> => {
    if (!allowed || inFlight.current) return;
    inFlight.current = true;
    dispatch({ type: 'sendStarted' });
    try {
      const result = await sendBroadcast(buildBroadcastPayload(state.values));
      dispatch({ type: 'sendSucceeded', result });
    } catch (error: unknown) {
      dispatch({ type: 'sendFailed', message: messageOf(error, 'Could not send the broadcast.') });
    } finally {
      inFlight.current = false;
    }
  }, [allowed, state.values]);

  const edit = useCallback((patch: Partial<BroadcastFormValues>) => dispatch({ type: 'edit', patch }), []);
  const review = useCallback(() => dispatch({ type: 'review' }), []);
  const back = useCallback(() => dispatch({ type: 'back' }), []);
  const acknowledge = useCallback((value: boolean) => dispatch({ type: 'acknowledge', value }), []);
  const reset = useCallback((values: BroadcastFormValues) => dispatch({ type: 'reset', values }), []);

  return { state, canSend: allowed, edit, review, back, acknowledge, send, reset };
}
