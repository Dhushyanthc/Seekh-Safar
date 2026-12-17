// Seed data bundled for offline demo mode (copied from reference/; see backend/data/seed for the server copy).
import biryani from './seed/profiles/biryani.json';
import dosa from './seed/profiles/dosa.json';
import mithai from './seed/profiles/mithai.json';
import snacks from './seed/profiles/snacks.json';
import counts from './seed/counts.json';
import type { DishProfile } from '../story/types';

export const SEED_PROFILES: Record<string, DishProfile> = {
  biryani: biryani as DishProfile,
  snacks: snacks as DishProfile,
  mithai: mithai as DishProfile,
  dosa: dosa as DishProfile,
};

export const SEED_DISHES = Object.keys(SEED_PROFILES);
export const SEED_COUNTS: Record<string, number> = counts.counts;
