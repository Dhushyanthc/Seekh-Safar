// The backend resolver: AI mapping and AI-written stories, with the offline resolver behind every call.
import { ApiError, type Api } from '../api/client';
import { SEED_PROFILES } from '../data/seed';
import { matchDish } from './matchers';
import type { Resolver } from './types';

/** Dish category (prompt 01) → the seed story told while a new dish's own story is being written. */
const CATEGORY_SEED: Record<string, string> = {
  biryani: 'biryani',
  meals_tiffin: 'biryani',
  other_food: 'biryani',
  snacks: 'snacks',
  bakery: 'snacks',
  beverages: 'snacks',
  mithai: 'mithai',
  south_indian: 'dosa',
};

export function remoteResolver(api: Api, offline: Resolver, mostTold: () => string): Resolver {
  // what the AI made of each new dish, so its category story can stand in while the real one is written
  const said = new Map<string, { category: string; name: string }>();
  return {
    async mapDish(text, inputMode) {
      try {
        const r = await api.mapDish(text, inputMode);
        if (!r.dish_id) return { dish_id: null, cached: false, provider: r.provider };
        said.set(r.dish_id, { category: r.category, name: r.name });
        return {
          dish_id: r.dish_id,
          cached: r.cached,
          provider: r.provider,
          name: r.name,
          region: r.region_label,
        };
      } catch {
        return offline.mapDish(text, inputMode);
      }
    },
    async mapIdea(a) {
      try {
        const r = await api.mapIdea(a);
        return {
          maps_to: r.maps_to,
          quantity: r.user_numbers.quantity,
          quantity_text: r.user_numbers.quantity_text,
          provider: r.provider,
        };
      } catch {
        return offline.mapIdea(a);
      }
    },
    async loadProfile(dishId) {
      const seed = SEED_PROFILES[dishId];
      if (seed) return { profile: seed, source: 'seed' };
      try {
        const r = await api.story(dishId);
        return { profile: r.profile, source: r.source };
      } catch (e) {
        if (!(e instanceof ApiError) || e.status === 404 || e.status >= 500) {
          const hint = said.get(dishId);
          const near =
            (hint && CATEGORY_SEED[hint.category]) || matchDish(hint?.name ?? dishId).dish_id || mostTold();
          const profile = SEED_PROFILES[near];
          if (profile) return { profile, source: 'category' };
        }
        return null;
      }
    },
  };
}
