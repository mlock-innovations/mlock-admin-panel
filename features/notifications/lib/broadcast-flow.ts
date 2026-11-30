import {
  hasBroadcastErrors,
  validateBroadcastForm,
  type BroadcastFormErrors,
  type BroadcastFormValues,
} from './broadcast-form';
import type { BroadcastResult } from './broadcast-result';

export type FlowStep = 'edit' | 'confirm' | 'sending' | 'done';
export type ReachStatus = 'idle' | 'loading' | 'ready' | 'failed';

export interface FlowState {
  step: FlowStep;
  values: BroadcastFormValues;
  errors: BroadcastFormErrors;
  reach: number | null;
  reachStatus: ReachStatus;
  reachError: string | null;
  acknowledged: boolean;
  sendError: string | null;
  result: BroadcastResult | null;
}

export type FlowAction =
  | { type: 'edit'; patch: Partial<BroadcastFormValues> }
  | { type: 'review' }
  | { type: 'back' }
  | { type: 'reachLoaded'; reach: number }
  | { type: 'reachFailed'; message: string }
  | { type: 'acknowledge'; value: boolean }
  | { type: 'sendStarted' }
  | { type: 'sendSucceeded'; result: BroadcastResult }
  | { type: 'sendFailed'; message: string }
  | { type: 'reset'; values: BroadcastFormValues };

export function createFlowState(values: BroadcastFormValues): FlowState {
  return {
    step: 'edit',
    values,
    errors: {},
    reach: null,
    reachStatus: 'idle',
    reachError: null,
    acknowledged: false,
    sendError: null,
    result: null,
  };
}

// Sending is allowed only on the confirm step, once we know how many people
// it would reach and that number is above zero. Sending to every user also
// needs the person to tick the "I understand" box.
export function canSend(state: FlowState): boolean {
  if (state.step !== 'confirm') return false;
  if (state.reachStatus !== 'ready' || state.reach === null || state.reach <= 0) return false;
  if (state.values.audience === 'all' && !state.acknowledged) return false;
  return true;
}

function clearErrorsFor(errors: BroadcastFormErrors, patch: Partial<BroadcastFormValues>): BroadcastFormErrors {
  const next: BroadcastFormErrors = { ...errors };
  if ('title' in patch) delete next.title;
  if ('subject' in patch) delete next.subject;
  if ('body' in patch) delete next.body;
  if ('users' in patch || 'audience' in patch) delete next.users;
  if ('station' in patch || 'audience' in patch) delete next.station;
  return next;
}

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'edit': {
      if (state.step !== 'edit') return state;
      return {
        ...state,
        values: { ...state.values, ...action.patch },
        errors: clearErrorsFor(state.errors, action.patch),
        acknowledged: false,
      };
    }
    case 'review': {
      if (state.step !== 'edit') return state;
      const errors = validateBroadcastForm(state.values);
      if (hasBroadcastErrors(errors)) return { ...state, errors };
      return {
        ...state,
        step: 'confirm',
        errors: {},
        reach: null,
        reachStatus: 'loading',
        reachError: null,
        acknowledged: false,
        sendError: null,
      };
    }
    case 'back': {
      if (state.step !== 'confirm') return state;
      return {
        ...state,
        step: 'edit',
        reach: null,
        reachStatus: 'idle',
        reachError: null,
        acknowledged: false,
        sendError: null,
      };
    }
    case 'reachLoaded': {
      if (state.step !== 'confirm') return state;
      return { ...state, reach: action.reach, reachStatus: 'ready', reachError: null };
    }
    case 'reachFailed': {
      if (state.step !== 'confirm') return state;
      return { ...state, reach: null, reachStatus: 'failed', reachError: action.message };
    }
    case 'acknowledge': {
      if (state.step !== 'confirm') return state;
      return { ...state, acknowledged: action.value };
    }
    case 'sendStarted': {
      if (!canSend(state)) return state;
      return { ...state, step: 'sending', sendError: null };
    }
    case 'sendSucceeded': {
      if (state.step !== 'sending') return state;
      return { ...state, step: 'done', result: action.result, sendError: null };
    }
    case 'sendFailed': {
      if (state.step !== 'sending') return state;
      return { ...state, step: 'confirm', sendError: action.message };
    }
    case 'reset':
      return createFlowState(action.values);
  }
}
