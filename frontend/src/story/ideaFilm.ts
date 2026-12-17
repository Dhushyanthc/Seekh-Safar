// Port of the prototype's ideaInfo(): the user's own idea is mapped to the nearest path, and at Padaav 1 their
// numbers replace the story's numbers in that path's mini-video. Pure function; every rupee computed here.
import { ASK_AFTER, ASK_AFTER_HI } from './buildStory';
import { inr } from './format';
import type { DecisionStop, DemoIdea, DishProfile, PathOption, Scene, Story } from './types';

/** An idea as the flow sees it: what was said, a short label, and the user's numbers (if any). */
export type Idea = Pick<DemoIdea, 'said' | 'short' | 'qty' | 'qtyHi' | 'n'>;

export interface IdeaInfo {
  key: PathOption['key'];
  said: string;
  short: string;
  res: string;
  after?: string;
  afterHi?: string;
  /** e.g. "8–10 dabbe"; null when the idea carried no usable numbers. */
  nums: string | null;
  /** The rebuilt mini-video, or null when the path's own film is used. */
  film: Scene[] | null;
}

const round100 = (x: number): number => Math.round(x / 100) * 100;
const num = (s: string): number => parseInt(s.replace(/[^0-9]/g, ''), 10);

export function ideaFilm(
  story: Story,
  d: DishProfile,
  stop: DecisionStop,
  o: PathOption,
  idea: Idea,
): IdeaInfo {
  const [u, uHi, soldVerb] = d.p1_unit;
  const info: IdeaInfo = {
    key: o.key,
    said: idea.said,
    short: idea.short,
    res: o.res,
    after: o.after,
    afterHi: o.afterHi,
    nums: null,
    film: null,
  };
  if (stop.id !== 'p1') return info;
  const base = story.films[`p1${o.key}` as 'p1A' | 'p1B' | 'p1C'];

  if (o.key === 'A' && idea.qty) {
    const film: Scene[] = structuredClone(base);
    info.nums = idea.qty + ' ' + u;
    film[0] = {
      ...film[0]!,
      sub: 'Din 1: aapka plan — ' + idea.qty + ' ' + u + '.',
      hi: 'पहला दिन: आपका प्लान — ' + (idea.qtyHi ?? idea.qty) + ' ' + uHi + '।',
      props: film[0]!.props.map((q) => (q.t === 'big' ? { ...q, a: idea.qty, b: u + ', aapka plan' } : q)),
    };
    film[1] = {
      ...film[1]!,
      sub: 'Padosiyon se review: “chakh ke batana!”',
      hi: 'पड़ोसियों से रिव्यू: चख के बताना!',
    };
    info.film = film;
    return info;
  }

  if (o.key === 'B' && idea.n) {
    const n = idea.n;
    const sold = parseInt(d.v.sold, 10);
    const waste = n - sold;
    if (!(waste > 0)) return info; // their batch sold out in the story's numbers: keep the path's own film
    const money = round100((num(d.v.bw) * waste) / Math.max(1, num(d.v.b1) - sold));
    const film: Scene[] = structuredClone(base);
    info.nums = n + ' ' + u;
    film[0] = {
      ...film[0]!,
      sub: 'Din 1: seedha ' + n + ' ' + u + ' taiyaar.',
      hi: 'पहला दिन: सीधा ' + n + ' ' + uHi + ' तैयार।',
      props: film[0]!.props.map((q) => (q.t === 'big' ? { ...q, a: String(n), b: u + ', din 1' } : q)),
    };
    film[1] = {
      ...film[1]!,
      sub: 'Zomato pe list kiya — par koi jaanta nahi.',
      hi: 'ज़ोमैटो पे लिस्ट किया — पर कोई जानता नहीं।',
      props: film[1]!.props.map((q) => (q.t === 'phone' ? { ...q, a: 'ZOMATO' } : q)),
    };
    film[2] = {
      ...film[2]!,
      sub: 'Shaam tak sirf ' + sold + ' ' + u + ' ' + soldVerb + '.',
      hi: 'शाम तक सिर्फ़ ' + sold + ' ' + uHi + ' बिके।',
      props: film[2]!.props.map((q) => (q.t === 'big' ? { ...q, a: sold + '/' + n } : q)),
    };
    film[3] = {
      ...film[3]!,
      sub: waste + ' ' + u + ' waste — ₹' + inr(money) + ' doob gaye.',
      hi: waste + ' ' + uHi + ' वेस्ट — ' + money + ' रुपये डूब गए।',
      props: film[3]!.props.map((q) => (q.t === 'cash' ? { ...q, a: '−₹' + inr(money) } : q)),
    };
    info.res = waste + ' ' + u + ' waste, ₹' + inr(money) + ' ka saman doob gaya.';
    info.after = 'Is raaste pe ' + waste + ' ' + u + ' bekaar, ₹' + inr(money) + ' doob gaye.' + ASK_AFTER;
    info.afterHi = 'इस रास्ते पे ' + waste + ' ' + uHi + ' बेकार, ' + money + ' रुपये डूब गए।' + ASK_AFTER_HI;
    info.film = film;
  }
  return info;
}

/** "8–10" → "8 से 10" for the Hindi voice; plain numbers pass through. */
export function rangeHi(text: string): string {
  const m = text.match(/^\s*(\d+)\s*[–-]\s*(\d+)\s*$/);
  return m ? `${m[1]} से ${m[2]}` : text;
}

/** Turn an idea-mapper result (prompt 03) into an Idea the flow can use. Numbers only feed Padaav 1. */
export function ideaFromMapping(
  said: string,
  short: string,
  mapsTo: PathOption['key'],
  nums: { quantity: number | null; quantity_text: string | null },
): Idea {
  const idea: Idea = { said, short };
  if (mapsTo === 'A' && (nums.quantity_text || nums.quantity != null)) {
    idea.qty = nums.quantity_text ?? String(nums.quantity);
    idea.qtyHi = rangeHi(idea.qty);
  } else if (mapsTo === 'B' && nums.quantity != null) {
    idea.n = Math.round(nums.quantity);
  }
  return idea;
}
