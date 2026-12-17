// Scripted demo users for /demo (port of playU1 / playU2). Each step waits for a moment in the flow, then
// acts exactly like a tap or an answer. Answers go through engine.answer(), the same path as real speech.
import type { CoachEngine } from './engine';
import { inr } from '../story/format';
import type { CoachState } from './types';

interface Step {
  when: (s: CoachState) => boolean;
  delay: number;
  say?: string | (() => string);
  act?: () => void;
}

const TICK = 250;

export function runDemo(engine: CoachEngine, user: 1 | 2): () => void {
  const e = engine;
  const steps: Step[] = user === 1 ? userOne(e) : userTwo(e);
  e.narrate('');
  e.playVideo();
  let idx = 0;
  let wait = -1;
  const iv = setInterval(() => {
    const st = steps[idx];
    if (!st) return clearInterval(iv);
    if (wait < 0) {
      if (st.when(e.getState())) wait = Math.ceil(st.delay / TICK);
      return;
    }
    if (wait-- > 0) return;
    wait = -1;
    idx++;
    if (st.say) e.narrate(typeof st.say === 'function' ? st.say() : st.say);
    st.act?.();
  }, TICK);
  return () => clearInterval(iv);
}

const idle = (s: CoachState) => !s.busy;
const filmReady = (fid: string) => (s: CoachState) =>
  s.mode === 'film' && !s.mv && !s.busy && s.filmCur === fid;
const micReady = (forWhat: 'dish' | 'ask') => (s: CoachState) =>
  s.mode === 'listen' && s.micFor === forWhat && s.mic?.stage === 'ready';

function userOne(e: CoachEngine): Step[] {
  return [
    {
      when: (s) => s.phase === 'video',
      delay: 2500,
      say: 'User 1: video dekha (demo ke liye skip)',
      act: () => e.startCoach(),
    },
    {
      when: (s) => s.mode === 'dish' && idle(s),
      delay: 900,
      say: 'User 1 tile dabata hai: “Biryani” (top-3 tile → kahani pehle se bani)',
      act: () => void e.pickDish('biryani', 'tile'),
    },
    {
      when: (s) => s.mode === 'ask' && s.cur === 0 && idle(s),
      delay: 900,
      say: 'Faisla 1 — User 1 bolkar jawab deta hai',
      act: () => e.openMic(),
    },
    {
      when: micReady('ask'),
      delay: 1000,
      say: () => `Apna idea bola: “${e.story.ideas.p1[0]!.said}” → AI: raasta A, uske number se video`,
      act: () => void e.answer(e.story.ideas.p1[0]!.said, 'voice'),
    },
    { when: filmReady('p1A'), delay: 1600, say: 'Road pe video card → khola', act: () => e.openFilm('p1A') },
    {
      when: (s) => s.mode === 'ask' && s.cur === 2 && idle(s),
      delay: 900,
      say: 'Faisla 2 (tap): “Pehle saare kharche jodo”',
      act: () => e.choose(2, 1),
    },
    {
      when: filmReady('p3B'),
      delay: 1600,
      say: () => `Is raaste ka video: hisaab → ₹${e.story.money.B} har ${e.profile.unit}`,
      act: () => e.openFilm('p3B'),
    },
    {
      when: (s) => s.mode === 'done' && idle(s),
      delay: 1200,
      say: 'User 1: dono faisle pehli baar mein. Creator report taiyaar (notebook ke neeche).',
    },
  ];
}

function userTwo(e: CoachEngine): Step[] {
  return [
    {
      when: (s) => s.phase === 'video',
      delay: 2500,
      say: 'User 2: video dekha (demo ke liye skip)',
      act: () => e.startCoach(),
    },
    {
      when: (s) => s.mode === 'dish' && idle(s),
      delay: 900,
      say: 'User 2: “Kuch aur” — bolkar batata hai',
      act: () => e.openMic(),
    },
    {
      when: micReady('dish'),
      delay: 1000,
      say: 'Bola: “Main ghar pe dosa banata hoon” → AI: Dosa (South India)',
      act: () => void e.answer('Main ghar pe dosa banata hoon', 'voice'),
    },
    {
      when: (s) => s.mode === 'ask' && s.cur === 0 && idle(s),
      delay: 900,
      say: () => `Faisla 1 (tap): “${e.decision('p1')?.opts[0]?.short ?? ''}”`,
      act: () => e.choose(0, 0),
    },
    { when: filmReady('p1A'), delay: 1600, act: () => e.openFilm('p1A') },
    {
      when: (s) => s.mode === 'ask' && s.cur === 2 && idle(s),
      delay: 900,
      say: 'Faisla 2 — User 2 bolkar jawab deta hai',
      act: () => e.openMic(),
    },
    {
      when: micReady('ask'),
      delay: 1000,
      say: () => `Apna idea bola: “${e.story.ideas.p3[0]!.said}” → AI: raasta A`,
      act: () => void e.answer(e.story.ideas.p3[0]!.said, 'voice'),
    },
    {
      when: filmReady('p3A'),
      delay: 1600,
      say: () => `Is raaste ka video: socha ₹${inr(e.story.money.thought)}, mila ₹${inr(e.story.money.Am)}`,
      act: () => e.openFilm('p3A'),
    },
    {
      when: (s) => s.mode === 'again' && !s.tagged.p3 && idle(s),
      delay: 900,
      say: 'Doosra raasta chunne se pehle: video 1:42 wala hissa',
      act: () => e.playTag(),
    },
    {
      when: (s) => s.mode === 'again' && !!s.tagged.p3 && idle(s),
      delay: 900,
      say: '“Doosra raasta chuno”',
      act: () => e.otherPath(),
    },
    {
      when: (s) => s.mode === 'ask' && s.cur === 2 && idle(s),
      delay: 900,
      say: 'Ab chuna: “Pehle saare kharche jodo”',
      act: () => e.choose(2, 1),
    },
    { when: filmReady('p3B'), delay: 1600, act: () => e.openFilm('p3B') },
    {
      when: (s) => s.mode === 'done' && idle(s),
      delay: 1200,
      say: 'User 2: dosa ki kahani → nuksaan wala raasta → video 1:42 → khud theek. Creator report taiyaar.',
    },
  ];
}
