// Offline resolver: seed stories + the keyword matcher. Used when there is no backend (and as the fallback).
import { SEED_PROFILES } from '../data/seed';
import { matchDish, matchIdea } from './matchers';
import type { Resolver } from './types';

export function offlineResolver(prebuilt: string[]): Resolver {
  const cache = new Set(prebuilt);
  return {
    async mapDish(text) {
      const m = matchDish(text);
      if (!m.dish_id || !SEED_PROFILES[m.dish_id])
        return { dish_id: null, cached: false, provider: 'offline' };
      const cached = cache.has(m.dish_id);
      cache.add(m.dish_id);
      return { dish_id: m.dish_id, cached, provider: 'offline' };
    },
    async mapIdea({ stop, text, tried }) {
      return { ...matchIdea(stop, text, tried), provider: 'offline' };
    },
    async loadProfile(dishId) {
      const profile = SEED_PROFILES[dishId];
      return profile ? { profile, source: 'seed' } : null;
    },
  };
}
