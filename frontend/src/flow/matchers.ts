// Offline matching (no backend): a tiny keyword matcher with the same output shape as the AI mappers
// (prompts 01 and 03). Phrase chips and typed answers both go through here, so demo == real code path.
import type { PathKey } from '../story/types';

export interface DishMatch {
  /** A dish id we have a story for, or null when unclear / not food. */
  dish_id: string | null;
  /** What the user's words were heard as (for the notebook). */
  heard: string;
}

export interface IdeaMatch {
  maps_to: PathKey | 'none';
  quantity: number | null;
  quantity_text: string | null;
}

const norm = (t: string) =>
  t
    .toLowerCase()
    .replace(/[“”"'.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// dish id → words that point to it. Unknown dishes of a known kind fall back to the nearest seed story.
const DISH_WORDS: [string, RegExp][] = [
  ['biryani', /biry?ani|pulao|pulav|बिरयानी|rajma|chawal|khichdi|chole|thali|tiffin|dal makhani/],
  ['snacks', /samos|samosa|snack|kachori|pakod|pakor|momo|vada pav|chaat|bhel|समोस/],
  ['mithai', /mithai|ladoo|laddu|laddoo|barfi|halwa|jalebi|rasgull|gulab jamun|sweet|peda|मिठाई|लड्डू/],
  ['dosa', /dosa|dosai|idli|uttapam|vada|appam|sambar|upma|डोसा|इडली/],
];

export function matchDish(text: string): DishMatch {
  const t = norm(text);
  for (const [id, re] of DISH_WORDS) if (re.test(t)) return { dish_id: id, heard: id };
  return { dish_id: null, heard: '' };
}

const NUM_WORDS: Record<string, number> = {
  das: 10,
  pandrah: 15,
  bees: 20,
  tees: 30,
  chalees: 40,
  pachaas: 50,
  pachas: 50,
  sau: 100,
  'dedh sau': 150,
  'do sau': 200,
};

/** Pull a quantity from the user's words: "8–10" → {9, "8–10"}, "80" → {80, "80"}. */
export function extractQuantity(text: string): { quantity: number | null; quantity_text: string | null } {
  const t = text.replace(/₹\s?\d[\d,]*/g, ' '); // money is not a quantity
  const range = t.match(/(\d+)\s*(?:[–-]|se|to)\s*(\d+)/i);
  if (range) {
    const a = Number(range[1]);
    const b = Number(range[2]);
    if (b > a) return { quantity: Math.round((a + b) / 2), quantity_text: `${a}–${b}` };
  }
  const n = t.match(/\d+/);
  if (n) return { quantity: Number(n[0]), quantity_text: n[0] };
  const low = norm(t);
  for (const [w, v] of Object.entries(NUM_WORDS).sort((x, y) => y[0].length - x[0].length)) {
    if (new RegExp(`\\b${w}\\b`).test(low)) return { quantity: v, quantity_text: String(v) };
  }
  return { quantity: null, quantity_text: null };
}

const IDEA_WORDS: Record<'p1' | 'p3', [PathKey, RegExp][]> = {
  p1: [
    ['B', /zomato|swiggy|app pe|seedha|bahut saar|zyada bana/],
    ['C', /machine|bartan|oven|fryer|bhatti|tawa|grinder|setup|dukaan|khareed/],
    ['A', /review|sample|chakh|padosi|society|office|thod|chhota|kam se/],
  ],
  p3: [
    ['B', /jod|kharch|commission|packing|hisaab|gin/],
    ['C', /sasta|kam kar|ghata|discount|daam kam|price kam/],
    ['A', /bach|munafa|orders?/],
  ],
};

export function matchIdea(stop: string, text: string, tried: PathKey[]): IdeaMatch {
  const none: IdeaMatch = { maps_to: 'none', quantity: null, quantity_text: null };
  const rules = IDEA_WORDS[stop as 'p1' | 'p3'];
  if (!rules) return none;
  const t = norm(text);
  const hit = rules.find(([k, re]) => re.test(t) && !tried.includes(k));
  if (!hit) return none;
  const nums = stop === 'p1' ? extractQuantity(text) : { quantity: null, quantity_text: null };
  return { maps_to: hit[0], ...nums };
}
