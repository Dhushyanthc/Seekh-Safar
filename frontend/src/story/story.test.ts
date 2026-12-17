import { describe, expect, it } from 'vitest';
import { SEED_PROFILES } from '../data/seed';
import biryaniStory from '../data/seed/stories/biryani.json';
import dosaStory from '../data/seed/stories/dosa.json';
import mithaiStory from '../data/seed/stories/mithai.json';
import snacksStory from '../data/seed/stories/snacks.json';
import { buildStory } from './buildStory';
import { inr } from './format';
import { ideaFilm, ideaFromMapping } from './ideaFilm';
import { money, moneyProblems } from './money';
import { decisionStatus, hadMistake, statusOnRight } from './status';
import type { DecisionStop, DishProfile } from './types';

const FIXTURES = { biryani: biryaniStory, snacks: snacksStory, mithai: mithaiStory, dosa: dosaStory };

describe('buildStory reproduces reference/stories', () => {
  for (const [id, fixture] of Object.entries(FIXTURES)) {
    it(id, () => {
      expect(buildStory(SEED_PROFILES[id]!)).toEqual(fixture);
    });
  }
});

describe('money table (brief section 4.1)', () => {
  const table: Record<string, [number, number, number, number, number, number, number]> = {
    biryani: [24, 47, 4, 66000, 14400, 28200, 3000],
    snacks: [20, 37, 7, 68000, 16000, 29600, 7000],
    mithai: [32, 67, 12, 48000, 9600, 20100, 4500],
    dosa: [23, 42, 10, 66500, 16100, 29400, 8750],
  };
  for (const [id, [A, B, C, thought, Am, Bm, Cm]] of Object.entries(table)) {
    it(id, () => {
      const m = money(SEED_PROFILES[id]!);
      expect({ A: m.A, B: m.B, C: m.C, thought: m.thought, Am: m.Am, Bm: m.Bm, Cm: m.Cm }).toEqual({
        A,
        B,
        C,
        thought,
        Am,
        Bm,
        Cm,
      });
      expect(moneyProblems(m)).toEqual([]);
    });
  }

  it('flags a profile that breaks the contract checks', () => {
    // price barely above ingredients: B < 20 and C <= 0
    expect(moneyProblems(money({ P: 100, S: 60, Pc: 90, qty: 300 }))).toEqual(['0 < C < A < B', 'B >= 20']);
  });
});

describe('ideaFilm (user numbers)', () => {
  const mithai = SEED_PROFILES.mithai as DishProfile;
  const story = buildStory(mithai);
  const p1 = story.stops[0] as DecisionStop;

  it('80 dabbe straight on the app → 68 waste → ₹8,900', () => {
    const idea = ideaFromMapping('Seedha 80 dabbe Zomato pe', 'Seedha 80 dabbe, Zomato pe', 'B', {
      quantity: 80,
      quantity_text: '80',
    });
    const info = ideaFilm(story, mithai, p1, p1.opts[1]!, idea);
    expect(info.nums).toBe('80 dabbe');
    expect(info.res).toBe('68 dabbe waste, ₹8,900 ka saman doob gaya.');
    expect(info.film?.[3]?.sub).toBe('68 dabbe waste — ₹8,900 doob gaye.');
    expect(info.film?.[3]?.props.find((p) => p.t === 'cash')?.a).toBe('−₹8,900');
    expect(info.film?.[2]?.props.find((p) => p.t === 'big')?.a).toBe('12/80');
    expect(info.after?.startsWith('Is raaste pe 68 dabbe bekaar, ₹8,900 doob gaye.')).toBe(true);
    // the story's own film is untouched
    expect(story.films.p1B[3]!.sub).toBe('38 dabbe kharab — ₹5,000 doob gaye.');
  });

  it('8–10 dabbe with neighbour reviews → path A with their numbers', () => {
    const idea = ideaFromMapping(
      '8–10 dabbe karke padosiyon se review lete hain',
      '8–10 dabbe + review',
      'A',
      {
        quantity: 9,
        quantity_text: '8–10',
      },
    );
    expect(idea.qtyHi).toBe('8 से 10');
    const info = ideaFilm(story, mithai, p1, p1.opts[0]!, idea);
    expect(info.nums).toBe('8–10 dabbe');
    expect(info.film?.[0]?.sub).toBe('Din 1: aapka plan — 8–10 dabbe.');
    expect(info.film?.[0]?.hi).toBe('पहला दिन: आपका प्लान — 8 से 10 डब्बे।');
    expect(info.film?.[0]?.props.find((p) => p.t === 'big')).toMatchObject({
      a: '8–10',
      b: 'dabbe, aapka plan',
    });
    expect(info.film?.[1]?.sub).toBe('Padosiyon se review: “chakh ke batana!”');
  });

  it('Padaav 3 ideas only choose the path', () => {
    const p3 = story.stops[2] as DecisionStop;
    const info = ideaFilm(story, mithai, p3, p3.opts[0]!, { said: 'x', short: 'x' });
    expect(info.film).toBeNull();
    expect(info.res).toBe(p3.opts[0]!.res);
  });

  it('a big batch that would all sell keeps the story film', () => {
    const info = ideaFilm(story, mithai, p1, p1.opts[1]!, { said: 'x', short: 'x', n: 10 });
    expect(info.film).toBeNull();
  });
});

describe('statuses', () => {
  const p3 = buildStory(SEED_PROFILES.biryani!).stops[2] as DecisionStop; // B is the right path
  it('maps tries to statuses', () => {
    expect(statusOnRight(0)).toBe('solid');
    expect(decisionStatus(p3, [])).toBe('idle');
    expect(decisionStatus(p3, [1])).toBe('solid');
    expect(decisionStatus(p3, [0, 1])).toBe('fixed');
    expect(decisionStatus(p3, [0, 2, 1])).toBe('shaky');
    expect(decisionStatus(p3, [0])).toBe('misread');
    expect(hadMistake([p3], { p3: [0, 1] })).toBe(true);
    expect(hadMistake([p3], { p3: [1] })).toBe(false);
  });
});

describe('inr', () => {
  it('uses Indian grouping', () => {
    expect([inr(4), inr(8900), inr(66000), inr(123456), inr(12345678)]).toEqual([
      '4',
      '8,900',
      '66,000',
      '1,23,456',
      '1,23,45,678',
    ]);
  });
});
