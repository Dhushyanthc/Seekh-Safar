import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SEED_PROFILES } from '../data/seed';
import { runDemo } from './demo';
import { CoachEngine } from './engine';
import { extractQuantity, matchDish, matchIdea } from './matchers';
import { notebook } from './notebook';
import { offlineResolver } from './offline';
import { rankTiles } from './tiles';
import type { CoachState } from './types';

const TILES = ['biryani', 'snacks', 'mithai'];

function makeEngine() {
  return new CoachEngine({
    resolver: offlineResolver(TILES),
    defaultProfile: SEED_PROFILES.biryani!,
    mostTold: 'biryani',
    tiles: TILES,
  });
}

/** Advance fake time until `pred` holds (or fail after `maxMs`). */
async function until(e: CoachEngine, pred: (s: CoachState) => boolean, maxMs = 600_000) {
  for (let t = 0; t < maxMs; t += 250) {
    if (pred(e.getState())) return;
    await vi.advanceTimersByTimeAsync(250);
  }
  throw new Error('timed out; state: ' + JSON.stringify({ mode: e.getState().mode, cur: e.getState().cur }));
}

describe('matchers', () => {
  it('maps dishes and ideas like the AI would', () => {
    expect(matchDish('Main ghar pe dosa banata hoon').dish_id).toBe('dosa');
    expect(matchDish('kuch nahi pata').dish_id).toBeNull();
    expect(matchIdea('p1', '8–10 dabbe karke padosiyon se review lete hain', [])).toEqual({
      maps_to: 'A',
      quantity: 9,
      quantity_text: '8–10',
    });
    expect(matchIdea('p1', 'Seedha 80 dabbe Zomato pe', []).maps_to).toBe('B');
    expect(matchIdea('p3', '₹110 toh bach raha hai, aur orders laayenge', []).maps_to).toBe('A');
    expect(matchIdea('p3', 'Pehle commission, packing sab jodke daam rakhenge', ['A']).maps_to).toBe('B');
    expect(matchIdea('p1', 'aaj mausam achha hai', []).maps_to).toBe('none');
    expect(extractQuantity('dedh sau dabbe').quantity).toBe(150);
  });

  it('ranks tiles from counts', () => {
    expect(
      rankTiles({ dosa: 5, biryani: 9, snacks: 7, mithai: 6 }, ['biryani', 'snacks', 'mithai', 'dosa']),
    ).toEqual({
      ids: ['biryani', 'snacks', 'mithai'],
      mostTold: 'biryani',
    });
  });
});

describe('coach flow (offline, fake timers)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('no answer buttons while Aman talks: a tile tap during a line is ignored', async () => {
    const e = makeEngine();
    e.startCoach();
    expect(e.getState().busy).toBe(true);
    await e.pickDish('mithai', 'tile');
    expect(e.getState().dish).toBeNull();
    await until(e, (s) => s.mode === 'dish' && !s.busy);
    await e.pickDish('mithai', 'tile');
    expect(e.getState().dish).toBe('mithai');
  });

  it('an old film card cannot be opened while the mic is open or Aman talks', async () => {
    const e = makeEngine();
    e.startCoach();
    await until(e, (s) => s.mode === 'dish' && !s.busy);
    await e.pickDish('biryani', 'tile');
    await until(e, (s) => s.mode === 'ask' && s.cur === 0 && !s.busy);
    e.choose(0, 0);
    await until(e, (s) => s.mode === 'film' && !s.busy && s.filmCur === 'p1A');
    e.openFilm('p1A');
    await until(e, (s) => s.mode === 'ask' && s.cur === 2 && !s.busy);
    e.openMic();
    expect(e.getState().mode).toBe('listen');
    e.openFilm('p1A');
    expect(e.getState().mv).toBeNull();
    await until(e, (s) => s.mic?.stage === 'ready');
    e.replay();
    expect(e.getState().busy).toBe(false);
  });

  it('demo user 1 finishes: biryani, idea → A with their numbers, both rules solid', async () => {
    const e = makeEngine();
    runDemo(e, 1);
    await until(e, (s) => s.mode === 'done' && !s.busy);
    const s = e.getState();
    expect(s.concepts).toEqual({ small: 'solid', signature: 'shown', cost: 'solid', channel: 'shown' });
    expect(s.ideas.p1A?.nums).toBe('20 plate');
    expect(s.bubble.startsWith('Shabaash! Aapne video bahut achhe se samjha.')).toBe(true);
    const nb = notebook(s, 's_0142', e.profile, 'Biryani · Snacks · Mithai (top 3) + Kuch aur');
    expect(nb.rules['1:42 asli kharcha']).toBe('samajh aaya');
    expect(nb.events.map((x) => x.step)).toEqual(['dish', 'p1', 'p1', 'p3', 'p3', 'finish']);
  });

  it('demo user 2 finishes: dosa by voice, wrong path at 1:42, clip, rewind, fixed', async () => {
    const e = makeEngine();
    runDemo(e, 2);
    await until(e, (s) => s.mode === 'done' && !s.busy);
    const s = e.getState();
    expect(s.dish).toBe('dosa');
    expect(s.dishSrc).toBe('AI ne abhi banayi → cache mein save');
    expect(s.concepts.small).toBe('solid');
    expect(s.concepts.cost).toBe('fixed');
    expect(s.bubble.startsWith('Badhiya! Ek jagah atke the, par ab woh bhi clear.')).toBe(true);
    expect(s.nodes.map((n) => n.id)).not.toContain('f:p3A'); // rewound off the road
    expect(s.events.some((x) => x.clip_watched === '1:42 – 1:54')).toBe(true);
  });

  it('unclear dish: Aman asks once more, then starts with the most-told dish', async () => {
    const e = makeEngine();
    e.startCoach();
    for (let round = 0; round < 2; round++) {
      await until(e, (s) => s.mode === 'dish' && !s.busy);
      e.openMic();
      await until(e, (s) => s.mic?.stage === 'ready');
      await e.answer('pata nahi', 'typed');
    }
    await until(e, (s) => s.mode === 'ask' && !s.busy);
    expect(e.getState().dish).toBe('biryani');
    expect(e.getState().dishVia).toBe('fallback');
  });

  it('an idea that maps to nothing keeps the tap options', async () => {
    const e = makeEngine();
    e.startCoach();
    await until(e, (s) => s.mode === 'dish' && !s.busy);
    await e.pickDish('mithai', 'tile');
    await until(e, (s) => s.mode === 'ask' && !s.busy);
    e.openMic();
    await until(e, (s) => s.mic?.stage === 'ready');
    await e.answer('aaj mausam achha hai', 'typed');
    expect(e.getState().mode).toBe('ask');
    expect(e.getState().bubble).toBe('Theek se samajh nahi aaya, neeche se ek raasta chuniye.');
  });

  it('big-batch idea rebuilds the film with their numbers (80 dabbe → ₹8,900)', async () => {
    const e = makeEngine();
    e.startCoach();
    await until(e, (s) => s.mode === 'dish' && !s.busy);
    await e.pickDish('mithai', 'tile');
    await until(e, (s) => s.mode === 'ask' && !s.busy);
    e.openMic();
    await until(e, (s) => s.mic?.stage === 'ready');
    await e.answer('Seedha 80 dabbe Zomato pe', 'typed');
    await until(e, (s) => s.mode === 'film');
    expect(e.films.p1B[3]!.sub).toBe('68 dabbe waste — ₹8,900 doob gaye.');
    expect(e.getState().ideas.p1B?.short).toBe('Seedha 80 dabbe, Zomato pe');
  });
});
