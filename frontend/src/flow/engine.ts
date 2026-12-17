// The coach state machine, ported from the prototype's Component (pickDish, reveal, choose, ideaInfo,
// afterFilm, otherPath, endRoad, playTag …). Every step waits for Aman's line to finish (voice gating);
// every timer carries a token so a newer step cancels older ones. Flow, paths, money and statuses are code.
import { buildStory } from '../story/buildStory';
import { fmtT } from '../story/format';
import { ideaFilm, ideaFromMapping, type Idea } from '../story/ideaFilm';
import { FINISH_HEAD, statusOnRight, type Status } from '../story/status';
import type {
  DecisionStop,
  DishProfile,
  FilmId,
  Films,
  PathKey,
  RuleId,
  Scene,
  Stop,
  Story,
} from '../story/types';
import { estimateMs, Talker, type AudioSource } from '../voice/tts';
import type { CoachState, Expr, InputMode, Mode, NotebookEvent, Resolver } from './types';

export const VIDEO_MS = 180000;
const FILM_SCENES = 4;
const KEYS: PathKey[] = ['A', 'B', 'C'];
const KEY_HI: Record<PathKey, string> = { A: 'ए', B: 'बी', C: 'सी' };

export const DISH_ASK = 'Video pura hua! Ab batao — aap kya achha banate ho?';
export const DISH_ASK_HI = 'वीडियो पूरा हुआ! अब बताओ — आप क्या अच्छा बनाते हो?';

const FILM_LINE_HI = 'चलो देखें, इस रास्ते पे क्या होता है — नीचे वीडियो दबाओ।';

const SRC = {
  tile: 'cache hit (top-3 tile, pehle se bani)',
  cached: 'cache hit (pehle kisi ne yahi bola tha)',
  generated: 'AI ne abhi banayi → cache mein save',
  fallback: 'fallback: sabse zyada bataayi gayi dish',
  category: 'nayi dish → milti-julti kahani (AI wali kahani agli baar cache se)',
};

type Timer = ReturnType<typeof setTimeout>;

export interface EngineOptions {
  resolver: Resolver;
  /** Seed profile for the default story (most-told dish). */
  defaultProfile: DishProfile;
  mostTold: string;
  /** Ids of the dish tiles (pre-built stories). */
  tiles: string[];
  talker?: Talker;
  /** True when a real <video> drives time: the engine then doesn't run its own video/clip clock. */
  realVideo?: boolean;
  /** Called for every new notebook event (streamed to the backend when there is one). */
  onEvent?: (e: NotebookEvent) => void;
  /** Speech-to-text for a recorded answer (Sarvam via the backend). Absent = chips and typing only. */
  transcribe?: (audio: Blob) => Promise<string>;
}

function freshState(phase: CoachState['phase']): CoachState {
  return {
    phase,
    vt: 0,
    clip: null,
    nodes: [],
    cur: -1,
    mode: null,
    bubTag: '',
    bubble: '',
    hi: '',
    seq: 0,
    expr: 'wave',
    tries: {},
    seen: {},
    filmCur: null,
    mv: null,
    mic: null,
    micFor: null,
    tagged: {},
    ended: false,
    rewinding: null,
    full: false,
    toast: null,
    saved: false,
    reminder: false,
    narr: '',
    concepts: { small: 'idle', signature: 'idle', cost: 'idle', channel: 'idle' },
    speaking: false,
    busy: false,
    sound: true,
    dish: null,
    dishVia: '',
    dishSaid: '',
    dishSrc: '',
    events: [],
    report: false,
    ideas: {},
  };
}

export class CoachEngine {
  state: CoachState;
  story: Story;
  profile: DishProfile;
  films: Films;
  readonly opts: EngineOptions;
  private listeners = new Set<() => void>();
  private timers: Timer[] = [];
  private iv: ReturnType<typeof setInterval> | null = null;
  private tok = 0;
  private filmTok = 0;
  private t0 = 0;
  private dishRetry = 0;
  private pendingDone: (() => void) | null = null;
  private talker: Talker;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;
  private loading = false;
  /** Which model (or code) understood the last answer: recorded in the notebook. */
  private provider = '';

  constructor(opts: EngineOptions) {
    this.opts = opts;
    this.talker = opts.talker ?? new Talker();
    this.profile = opts.defaultProfile;
    this.story = buildStory(this.profile);
    this.films = structuredClone(this.story.films);
    this.state = freshState('video');
  }

  // ---------- store ----------
  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getState = (): CoachState => this.state;
  private setState(patch: Partial<CoachState> | ((s: CoachState) => Partial<CoachState>)) {
    const p = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = { ...this.state, ...p };
    this.listeners.forEach((l) => l());
  }

  /** The backend answered: AI mapping and stories from now on (the resolver keeps its own offline fallback). */
  setResolver(r: Resolver): void {
    this.opts.resolver = r;
  }
  /** Recorded audio for Aman's lines (Sarvam); the browser voice stays as the fallback. */
  setVoice(src: AudioSource): void {
    this.talker.audioSource = src;
    this.talker.prefetch([DISH_ASK_HI]);
  }

  /** Tiles from the backend's counts (the top 3 + the most-told dish for unclear answers). */
  setTiles(ids: string[], mostTold: string): void {
    this.opts.tiles = ids;
    this.opts.mostTold = mostTold;
  }

  get stops(): Stop[] {
    return this.story.stops;
  }
  get voiceName(): string {
    return this.talker.voiceName;
  }

  /** Stop every timer and the voice (safe to call more than once; React StrictMode does). */
  dispose(): void {
    this.disposed = true;
    this.clearAll();
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.talker.hush();
    this.talker.stopPrefetch();
  }
  /** StrictMode mounts twice: the second mount brings the engine back to life. */
  revive(): void {
    this.disposed = false;
  }

  // ---------- timers (prototype later/schedule/after/clearFlow) ----------
  private later(fn: () => void, ms: number) {
    this.timers.push(setTimeout(fn, ms));
  }
  private schedule(fn: () => void, ms: number) {
    const t = this.tok;
    this.later(() => {
      if (t === this.tok) fn();
    }, ms);
  }
  private after(fn: () => void, ms = 600): () => void {
    const t = this.tok;
    return () => {
      if (t === this.tok) this.schedule(fn, ms);
    };
  }
  private stopInterval() {
    if (this.iv) clearInterval(this.iv);
    this.iv = null;
  }
  private clearFlow() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.stopInterval();
    this.tok++;
  }
  private clearAll() {
    this.clearFlow();
  }
  showToast(m: string): void {
    this.setState({ toast: m });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.setState({ toast: null }), 2600);
  }
  narrate(t: string): void {
    this.setState({ narr: t });
  }

  // ---------- voice ----------
  private talk(hi: string, text: string, onDone?: () => void): number {
    if (this.disposed) return 0;
    this.pendingDone = onDone ?? null;
    this.setState({ busy: true });
    return this.talker.talk(hi, text, this.state.sound, {
      onStart: () => this.setState({ speaking: true }),
      onDone: () => {
        this.setState({ speaking: false, busy: false });
        const cb = this.pendingDone;
        this.pendingDone = null;
        cb?.();
      },
    });
  }
  private hush() {
    this.talker.hush();
    this.pendingDone = null;
    this.setState({ speaking: false, busy: false });
  }
  private speak(tag: string, text: string, expr: Expr, mode: Mode, hi: string, onDone?: () => void) {
    this.setState((s) => ({ bubTag: tag, bubble: text, hi, expr, mode, seq: s.seq + 1 }));
    return this.talk(hi, text, onDone);
  }
  /** "Suno": replay Aman's current line. */
  replay(): void {
    const s = this.state;
    if (s.phase === 'coach' && !s.mv && !s.busy && s.mode !== 'listen')
      this.talk(this.state.hi, this.state.bubble, this.pendingDone ?? undefined);
  }
  /** Mute carries on with captions only. */
  toggleSound(): void {
    const on = !this.state.sound;
    this.setState({ sound: on });
    if (!on) {
      const cb = this.pendingDone;
      this.hush();
      if (cb) this.later(cb, 900);
    }
  }

  // ---------- notebook ----------
  private ev(o: Record<string, string | number | boolean>) {
    if (!this.t0) this.t0 = Date.now();
    const e: NotebookEvent = { t: fmtT(Date.now() - this.t0), ...o };
    this.setState((s) => ({ events: s.events.concat([e]) }));
    this.opts.onEvent?.(e);
  }
  private mark(rule: RuleId | null, st: Status) {
    if (rule) this.setState((s) => ({ concepts: { ...s.concepts, [rule]: st } }));
  }

  // ---------- video ----------
  playVideo(): void {
    this.clearFlow();
    this.hush();
    const keep = { sound: this.state.sound, narr: this.state.narr };
    this.setState({ ...freshState('video'), ...keep });
    if (this.opts.realVideo) return;
    this.runVideoClock();
  }
  private runVideoClock() {
    this.stopInterval();
    this.iv = setInterval(() => {
      const vt = this.state.vt + 250;
      if (vt >= VIDEO_MS) return this.startCoach();
      this.setState({ vt });
    }, 250);
  }
  /** The real lesson video could not load: carry on with the simulated player from the same moment. */
  videoFailed(): void {
    if (!this.opts.realVideo) return;
    this.opts.realVideo = false;
    if (this.state.phase === 'video') this.runVideoClock();
    else if (this.state.clip) this.runClipClock();
  }
  /** A real <video> reports its time here. */
  videoTime(ms: number): void {
    if (this.state.phase === 'video') this.setState({ vt: ms });
    else if (this.state.clip) {
      if (ms >= this.state.clip.to) this.stopClip();
      else this.setState({ clip: { ...this.state.clip, t: ms } });
    }
  }

  private useProfile(p: DishProfile) {
    this.profile = p;
    this.story = buildStory(p);
    this.films = structuredClone(this.story.films);
  }

  startCoach(): void {
    this.clearFlow();
    this.t0 = Date.now();
    this.dishRetry = 0;
    this.useProfile(this.opts.defaultProfile);
    this.setState({
      ...freshState('coach'),
      sound: this.state.sound,
      narr: this.state.narr,
      vt: VIDEO_MS,
      nodes: [{ id: 'start' }],
    });
    this.speak('AMAN', DISH_ASK, 'offer', 'dish', DISH_ASK_HI);
  }

  // ---------- personalise: dish ----------
  /** A tile tap, a mapped "Kuch aur" answer, or the most-told fallback → that dish's story. */
  async pickDish(
    id: string,
    via: 'tile' | 'voice' | 'fallback',
    said?: string,
    cached = true,
  ): Promise<void> {
    const s = this.state;
    if (via === 'tile' && (s.mode !== 'dish' || s.busy)) return;
    if (this.loading) return;
    this.loading = true;
    const tok = this.tok;
    let res: Awaited<ReturnType<Resolver['loadProfile']>>;
    try {
      res = await this.opts.resolver.loadProfile(id);
    } finally {
      this.loading = false;
    }
    if (tok !== this.tok || this.disposed) return;
    const profile = res?.profile ?? this.opts.defaultProfile;
    this.useProfile(profile);
    const src =
      via === 'tile'
        ? SRC.tile
        : via === 'fallback'
          ? SRC.fallback
          : res?.source === 'category'
            ? SRC.category
            : cached
              ? SRC.cached
              : SRC.generated;
    const D = this.profile;
    this.setState({
      dish: D.id,
      dishVia: via,
      dishSaid: said || D.name,
      dishSrc: src,
      mic: null,
      micFor: null,
    });
    this.ev(
      via === 'tile'
        ? { step: 'dish', tile: D.id === 'snacks' ? 'Snacks' : D.name, story: src }
        : {
            step: 'dish',
            said: said ?? '',
            ai_mapped_to: id,
            region: D.region,
            story: src,
            ...(via === 'voice' && this.provider ? { provider: this.provider } : {}),
          },
    );
    this.speak(
      'AMAN',
      D.echo,
      'cheer',
      'echo',
      D.echoHi,
      this.after(() => this.reveal(0), 500),
    );
  }

  /** "Kuch aur": the user's words (voice transcript, typed, or a demo phrase chip) → one dish. */
  async answerDish(text: string, inputMode: InputMode): Promise<void> {
    const s = this.state;
    if (s.mode !== 'listen' || s.micFor !== 'dish' || !text.trim()) return;
    this.setState({ mic: { stage: 'heard', text, what: 'Samajh raha hoon…' } });
    const tok = this.tok;
    const r = await this.opts.resolver.mapDish(text, inputMode);
    if (tok !== this.tok) return;
    this.provider = r.provider ?? '';
    if (r.dish_id) {
      const p = r.name ? null : await this.opts.resolver.loadProfile(r.dish_id);
      if (tok !== this.tok) return;
      const name = r.name || p?.profile.name || r.dish_id;
      const region = r.region ?? p?.profile.region ?? '';
      this.setState({
        mic: {
          stage: 'heard',
          text,
          what: `AI samjha → ${name}${region ? ` (${region})` : ''} · ${r.cached ? 'kahani cache se' : 'nayi kahani ban rahi hai…'}`,
        },
      });
      const id = r.dish_id;
      this.schedule(() => void this.pickDish(id, 'voice', text, r.cached), r.cached ? 1000 : 2400);
      return;
    }
    // unclear or not food: ask once more, then start with the most-told dish
    this.dishRetry++;
    this.setState({ mic: null, micFor: null });
    if (this.dishRetry === 1) {
      this.speak(
        'AMAN',
        'Theek se samajh nahi aaya. Apni dish ka naam bolo — jaise dosa, biryani, samose.',
        'think',
        'dish',
        'ठीक से समझ नहीं आया। अपनी डिश का नाम बोलो — जैसे डोसा, बिरयानी, समोसे।',
      );
      return;
    }
    const most =
      (await this.opts.resolver.loadProfile(this.opts.mostTold))?.profile ?? this.opts.defaultProfile;
    if (tok !== this.tok) return;
    this.speak(
      'AMAN',
      `Koi baat nahi! ${most.name} ki kahani se shuru karte hain — sabse zyada log yahi banate hain.`,
      'cheer',
      'echo',
      `कोई बात नहीं! ${most.hi} की कहानी से शुरू करते हैं — सबसे ज़्यादा लोग यही बनाते हैं।`,
      this.after(() => void this.pickDish(most.id, 'fallback', text), 300),
    );
  }

  // ---------- voice prefetch ----------
  /** While Aman says stop i, fetch what he says next: this stop's replies and the next stop's line. */
  private prefetchAfter(i: number) {
    const p = this.stops[i];
    const next = this.stops[i + 1];
    const lines: string[] = [];
    if (p?.kind === 'decision') lines.push(FILM_LINE_HI, p.rightHi, p.rightAfterHi);
    if (next) lines.push(next.kind === 'decision' ? next.askHi : next.sayHi);
    this.talker.prefetch(lines);
  }

  // ---------- story road ----------
  reveal(i: number): void {
    const p = this.stops[i];
    if (!p) return;
    this.setState((s) => ({ nodes: s.nodes.concat([{ id: p.id }]), cur: i, filmCur: null, mic: null }));
    if (p.kind === 'decision') {
      this.speak('AMAN · ' + p.tag, p.ask, 'offer', 'ask', p.askHi);
      this.mark(p.rule, 'checking');
      this.prefetchAfter(i); // after speak: this line's audio is asked for first
    } else if (p.kind === 'info') {
      this.speak(
        'AMAN · ' + p.tag,
        p.say,
        'explain',
        'say',
        p.sayHi,
        this.after(() => this.reveal(i + 1), 700),
      );
      this.mark(p.rule, 'shown');
      this.prefetchAfter(i);
    } else {
      const missed = this.missed();
      const head = missed ? FINISH_HEAD.missed : FINISH_HEAD.clean;
      this.speak(
        'AMAN · FINISH',
        head[0] + p.say.replace('Safar poora! ', ''),
        'cheer',
        'done',
        head[1] + p.sayHi.replace('सफ़र पूरा! ', ''),
      );
      this.setState({ saved: true, report: true });
      this.ev({ step: 'finish', understood: !missed ? 'sab pehli baar mein' : 'ek galti, phir khud theek' });
    }
  }

  /** Any wrong path picked at a decision (drives the finish line and the next-video pick). */
  missed(): boolean {
    return (['p1', 'p3'] as const).some((id) => {
      const q = this.decision(id);
      return (this.state.tries[id] ?? []).some((j) => q && !q.opts[j]?.ok);
    });
  }

  decision(id: string): DecisionStop | null {
    const q = this.stops.find((z) => z.id === id);
    return q && q.kind === 'decision' ? q : null;
  }

  /** Tap on path option j at decision i (or an idea mapped to it). */
  choose(i: number, k: number, via: InputMode | 'tap' = 'tap', idea?: Idea): void {
    const s = this.state;
    const p = this.stops[i];
    if (!p || p.kind !== 'decision') return;
    if ((s.mode !== 'ask' && !(via !== 'tap' && s.mode === 'listen')) || s.cur !== i) return;
    if (via === 'tap' && s.busy) return;
    const tr = s.tries[p.id] ?? [];
    if (tr.includes(k)) return;
    const o = p.opts[k]!;
    const fid = (p.id + o.key) as FilmId;
    let info = null;
    if (idea) {
      info = ideaFilm(this.story, this.profile, p, o, idea);
      this.films[fid] = info.film ?? structuredClone(this.story.films[fid]);
    } else {
      this.films[fid] = structuredClone(this.story.films[fid]);
    }
    this.talker.prefetch(this.films[fid].map((sc) => (sc as Scene).hi));
    this.setState({
      tries: { ...s.tries, [p.id]: tr.concat([k]) },
      nodes: s.nodes.concat([{ id: 'f:' + fid }]),
      filmCur: fid,
      mic: null,
      micFor: null,
      ideas: { ...s.ideas, [fid]: info ?? undefined },
    });
    const rule = p.clipLabel.split(' ')[0] + ' ' + p.rule;
    if (info && idea)
      this.ev({
        step: p.id,
        rule,
        said: idea.said,
        ai_mapped_to: o.key + ' · ' + o.short,
        user_numbers: info.nums ?? 'none',
        via,
        ...(this.provider ? { provider: this.provider } : {}),
      });
    this.speak(
      'AMAN',
      'Chalo dekhein, is raaste pe kya hota hai — neeche video dabao.',
      'down',
      'film',
      FILM_LINE_HI,
    );
    if (!info) this.ev({ step: p.id, rule, choice: o.key + ' · ' + o.short, via });
  }

  /** "Kuch aur? Apna idea bolo": the user's own idea → nearest path; their numbers drive the film. */
  async answerIdea(text: string, inputMode: InputMode): Promise<void> {
    const s = this.state;
    const i = s.cur;
    const p = this.stops[i];
    if (s.mode !== 'listen' || s.micFor !== 'ask' || !p || p.kind !== 'decision' || !text.trim()) return;
    this.setState({ mic: { stage: 'heard', text, what: 'Samajh raha hoon…' } });
    const tried = (s.tries[p.id] ?? []).map((j) => KEYS[j]!);
    const tok = this.tok;
    const r = await this.opts.resolver.mapIdea({
      dishId: this.profile.id,
      stop: p.id,
      tried,
      text,
      inputMode,
    });
    if (tok !== this.tok) return;
    this.provider = r.provider ?? '';
    const k = r.maps_to === 'none' ? -1 : KEYS.indexOf(r.maps_to);
    if (k < 0 || tried.includes(r.maps_to as PathKey)) {
      this.setState({ mic: null, micFor: null });
      this.speak(
        'AMAN · ' + p.tag,
        'Theek se samajh nahi aaya, neeche se ek raasta chuniye.',
        'think',
        'ask',
        'ठीक से समझ नहीं आया, नीचे से एक रास्ता चुनिए।',
      );
      return;
    }
    const o = p.opts[k]!;
    const idea = ideaFromMapping(text, '', o.key, r);
    idea.short = this.ideaShort(p.id, o.key, idea, text);
    const nums = idea.qty ?? (idea.n != null ? String(idea.n) : null);
    this.setState({
      mic: {
        stage: 'heard',
        text,
        what: `AI ne joda → Raasta ${o.key} (${o.short})${nums && p.id === 'p1' ? ` · aapke number: ${nums} ${this.profile.p1_unit[0]}` : ''}`,
      },
    });
    this.speak(
      'AMAN',
      `Achha idea! Ye raasta ${o.key} jaisa hai — aapke hi number se dekhte hain.`,
      'cheer',
      'listen',
      `अच्छा आइडिया! ये रास्ता ${KEY_HI[o.key]} जैसा है — आपके ही नंबर से देखते हैं।`,
      this.after(() => this.choose(i, k, inputMode, idea), 250),
    );
  }

  private ideaShort(stop: string, key: PathKey, idea: Idea, text: string): string {
    const u = this.profile.p1_unit[0];
    if (stop === 'p1' && key === 'A' && idea.qty) return `${idea.qty} ${u} + padosiyon ka review`;
    if (stop === 'p1' && key === 'B' && idea.n) return `Seedha ${idea.n} ${u}, Zomato pe`;
    const t = text.trim().replace(/[.!?]+$/, '');
    return t.length > 42 ? t.slice(0, 40).trimEnd() + '…' : t;
  }

  // ---------- mic sheet ----------
  openMic(): void {
    const md = this.state.mode;
    if ((md !== 'ask' && md !== 'dish') || this.state.busy) return;
    this.hush();
    this.setState({
      mode: 'listen',
      micFor: md === 'dish' ? 'dish' : 'ask',
      mic: { stage: 'listen' },
      expr: 'ear',
    });
    this.schedule(() => this.setState({ mic: { stage: 'ready' } }), 1400);
  }
  closeMic(): void {
    if (this.state.mode !== 'listen') return;
    this.clearFlow();
    this.setState((s) => ({
      mode: s.micFor === 'dish' ? 'dish' : 'ask',
      micFor: null,
      mic: null,
      expr: 'offer',
    }));
  }
  /** One entry point for a spoken/typed/chip answer in the listening sheet. */
  answer(text: string, inputMode: InputMode): Promise<void> {
    return this.state.micFor === 'dish' ? this.answerDish(text, inputMode) : this.answerIdea(text, inputMode);
  }

  // ---------- mini-video player ----------
  /** Film cards on the road can be opened only when Aman is quiet and no answer is in progress. */
  canOpenFilm(s: CoachState = this.state): boolean {
    return (
      s.phase === 'coach' &&
      !s.busy &&
      !s.mv &&
      !s.clip &&
      !s.rewinding &&
      !['listen', 'echo', 'rewind', 'clip'].includes(s.mode ?? '')
    );
  }
  openFilm(fid: FilmId | null): void {
    if (!fid || !this.films[fid] || !this.canOpenFilm()) return;
    this.clearFlow();
    this.hush();
    this.setState({ mv: { fid, i: 0, t: 0, dur: 2500, end: false } });
    this.iv = setInterval(() => this.tickFilm(), 100);
    this.playScene(fid, 0);
  }
  /** A scene lasts exactly as long as its narration. */
  private playScene(fid: FilmId, i: number) {
    const sc = this.films[fid][i] as Scene;
    const ft = ++this.filmTok;
    this.setState((s) => ({ mv: s.mv ? { ...s.mv, i, t: 0, dur: estimateMs(sc.hi, sc.sub) } : s.mv }));
    this.talk(sc.hi, sc.sub, () =>
      this.later(() => {
        if (ft !== this.filmTok) return;
        if (i < FILM_SCENES - 1) this.playScene(fid, i + 1);
        else this.endFilm();
      }, 300),
    );
  }
  private tickFilm() {
    const m = this.state.mv;
    if (!m || m.end) return;
    if (m.t < m.dur) this.setState({ mv: { ...m, t: Math.min(m.dur, m.t + 100) } });
  }
  private endFilm() {
    const m = this.state.mv;
    if (!m || m.end) return;
    this.filmTok++;
    this.hush();
    this.stopInterval();
    this.setState({ mv: { ...m, i: FILM_SCENES - 1, t: m.dur, end: true } });
    this.schedule(() => this.closeFilm(), 1500);
  }
  stepFilm(d: number): void {
    const m = this.state.mv;
    if (!m || m.end) return;
    const n = m.i + d;
    if (n > FILM_SCENES - 1) return this.endFilm();
    this.hush();
    this.playScene(m.fid, Math.max(0, n));
  }
  closeFilm(): void {
    const m = this.state.mv;
    if (!m) return;
    this.filmTok++;
    this.hush();
    this.clearFlow();
    const first = !this.state.seen[m.fid];
    this.setState((s) => ({ mv: null, seen: { ...s.seen, [m.fid]: true } }));
    if (first && this.state.mode === 'film' && this.state.filmCur === m.fid) this.afterFilm(m.fid);
    else if (['say', 'result'].includes(this.state.mode ?? '')) this.schedule(() => this.nextNow(), 1200);
  }

  private afterFilm(fid: FilmId) {
    const pi = this.stops.findIndex((q) => q.id === fid.slice(0, 2));
    const p = this.stops[pi] as DecisionStop;
    const o = p.opts.find((z) => z.key === fid.slice(2))!;
    const wrongs = (this.state.tries[p.id] ?? []).filter((j) => !p.opts[j]!.ok).length;
    if (o.ok) {
      const st = statusOnRight(wrongs);
      this.speak(
        'AMAN',
        wrongs === 0 ? p.right : p.rightAfter,
        'cheer',
        'result',
        wrongs === 0 ? p.rightHi : p.rightAfterHi,
        this.after(() => this.reveal(pi + 1), 700),
      );
      this.ev({ step: p.id, path: 'kaam bana', status: st });
      this.mark(p.rule, st);
    } else {
      const inf = this.state.ideas[fid];
      this.speak('AMAN', inf?.after ?? o.after ?? '', 'worried', 'again', inf?.afterHi ?? o.afterHi ?? '');
      this.mark(p.rule, 'misread');
      this.ev({ step: p.id, path: 'nuksaan', status: 'misread' });
    }
  }

  // ---------- wrong path: three choices ----------
  /** "Doosra raasta chuno": the wrong branch rewinds off the road. */
  otherPath(): void {
    const s = this.state;
    const p = this.stops[s.cur];
    if (s.mode !== 'again' || !p || s.busy) return;
    const nid = 'f:' + s.filmCur;
    this.clearFlow();
    this.setState({ rewinding: nid });
    let parts = 0;
    const finish = () => {
      if (++parts < 2) return;
      this.setState((q) => ({ nodes: q.nodes.filter((n) => n.id !== nid), rewinding: null, filmCur: null }));
      this.speak(
        'AMAN · ' + p.tag,
        'Ab baaki raaston mein se chuno.',
        'offer',
        'ask',
        'अब बाकी रास्तों में से चुनो।',
      );
    };
    this.ev({ step: p.id, rewind: 'wapas faisle pe' });
    this.speak(
      'AMAN',
      'Chalo, wapas faisle pe chalte hain.',
      'rewind',
      'rewind',
      'चलो, वापस फ़ैसले पे चलते हैं।',
      this.after(finish, 150),
    );
    this.schedule(finish, 1300);
  }

  /** "Raasta yahin khatam karo". */
  endRoad(): void {
    const s = this.state;
    const p = this.stops[s.cur];
    if (s.mode !== 'again' || !p || p.kind !== 'decision' || s.busy) return;
    this.setState({ nodes: s.nodes.concat([{ id: 'end' }]), ended: true, saved: true, report: true });
    this.ev({ step: p.id, ended_here: true });
    this.speak(
      'AMAN · RAASTA KHATAM',
      'Theek hai, raasta yahin khatam. Video ka ' +
        p.clipLabel.split(' ')[0] +
        ' wala hissa ek baar zaroor dekhna.',
      'explain',
      'done',
      'ठीक है, रास्ता यहीं खत्म। वीडियो का वो हिस्सा एक बार ज़रूर देखना।',
    );
  }

  /** "Video 1:42 – 1:54 dekho": the creator's own clip plays in the video player at the top. */
  playTag(): void {
    const s = this.state;
    const p = this.stops[s.cur];
    if (s.mode !== 'again' || !p || p.kind !== 'decision' || s.busy) return;
    this.clearFlow();
    this.setState({ clip: { from: p.clip[0], to: p.clip[1], t: p.clip[0] }, full: false });
    this.speak(
      'AMAN',
      'Upar dekho — video ka woh hissa chal raha hai.',
      'point',
      'clip',
      'ऊपर देखो — वीडियो का वो हिस्सा चल रहा है।',
    );
    this.ev({ step: p.id, clip_watched: p.clipLabel });
    if (this.opts.realVideo) return;
    this.runClipClock();
  }
  private runClipClock() {
    this.stopInterval();
    this.iv = setInterval(() => {
      const c = this.state.clip;
      if (!c) return;
      const t = c.t + 250;
      if (t >= c.to) return this.stopClip();
      this.setState({ clip: { ...c, t } });
    }, 250);
  }
  stopClip(): void {
    const p = this.stops[this.state.cur];
    if (!this.state.clip || !p) return;
    this.stopInterval();
    this.setState((s) => ({ clip: null, tagged: { ...s.tagged, [p.id]: true } }));
    this.speak(
      'AMAN',
      'Ab batao — doosra raasta chunoge, ya yahin khatam karein?',
      'think',
      'again',
      'अब बताओ — दूसरा रास्ता चुनोगे, या यहीं खत्म करें?',
    );
  }

  /** "Aage ›" on info stops and after a right path. */
  nextNow(): void {
    const s = this.state;
    if (!['say', 'result'].includes(s.mode ?? '')) return;
    this.clearFlow();
    this.hush();
    this.reveal(s.cur + 1);
  }

  // ---------- screens ----------
  explore(): void {
    this.clearAll();
    this.hush();
    this.setState({ phase: 'browse', clip: null, mv: null });
    this.showToast('Aapke liye agle videos');
  }
  close(): void {
    this.clearAll();
    this.hush();
    this.setState({ phase: 'browse', clip: null, mv: null });
    this.showToast('Safar wahin ruka hai — jab chaho wahin se.');
  }
  toggleFull(): void {
    this.setState((q) => ({ full: !q.full }));
  }
  toggleReminder(): void {
    const on = !this.state.reminder;
    this.setState({ reminder: on });
    if (on) this.showToast('Reminder lag gaya: kal subah 11 baje');
  }
}
