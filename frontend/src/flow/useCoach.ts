import { createContext, useContext, useSyncExternalStore } from 'react';
import type { CoachEngine } from './engine';
import type { CoachState } from './types';

export const CoachContext = createContext<CoachEngine | null>(null);

export function useEngine(): CoachEngine {
  const e = useContext(CoachContext);
  if (!e) throw new Error('CoachContext missing');
  return e;
}

export function useCoachState(): CoachState {
  const e = useEngine();
  return useSyncExternalStore(e.subscribe, e.getState);
}
