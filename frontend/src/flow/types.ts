import type { IdeaInfo } from '../story/ideaFilm';
import type { Status } from '../story/status';
import type { DishProfile, FilmId, PathKey, RuleId } from '../story/types';
import type { IdeaMatch } from './matchers';

export type Phase = 'video' | 'coach' | 'browse';

/** What the answer tray is waiting for. Buttons show only for a mode and only when Aman is not talking. */
export type Mode =
  | 'dish' // dish tiles + Kuch aur
  | 'listen' // listening sheet (Kuch aur / Apna idea)
  | 'echo' // Aman echoes the dish
  | 'ask' // path options A/B/C + Apna idea
  | 'say' // info stop: Aage ›
  | 'film' // "Raaste ka video dekho"
  | 'result' // after the right path: Aage ›
  | 'again' // wrong path: clip / doosra raasta / khatam
  | 'clip'
  | 'rewind'
  | 'done';

export type Expr =
  | 'wave'
  | 'talk'
  | 'explain'
  | 'offer'
  | 'think'
  | 'happy'
  | 'cheer'
  | 'worried'
  | 'point'
  | 'down'
  | 'ear'
  | 'rewind';

export type InputMode = 'voice' | 'typed';

export interface MicState {
  /** listen → ready (chips / typing / recording) → heard (what the user said + what the AI made of it) */
  stage: 'listen' | 'ready' | 'heard';
  text?: string;
  what?: string;
}

export interface FilmPlayer {
  fid: FilmId;
  i: number;
  t: number;
  dur: number;
  end: boolean;
}

export type NotebookEvent = { t: string } & Record<string, string | number | boolean>;

export interface CoachState {
  phase: Phase;
  vt: number;
  clip: { from: number; to: number; t: number } | null;
  nodes: { id: string }[];
  cur: number;
  mode: Mode | null;
  bubTag: string;
  bubble: string;
  hi: string;
  seq: number;
  expr: Expr;
  tries: Record<string, number[]>;
  seen: Partial<Record<FilmId, boolean>>;
  filmCur: FilmId | null;
  mv: FilmPlayer | null;
  mic: MicState | null;
  micFor: 'dish' | 'ask' | null;
  tagged: Record<string, boolean>;
  ended: boolean;
  rewinding: string | null;
  full: boolean;
  toast: string | null;
  saved: boolean;
  reminder: boolean;
  narr: string;
  concepts: Record<RuleId, Status>;
  speaking: boolean;
  busy: boolean;
  sound: boolean;
  dish: string | null;
  dishVia: 'tile' | 'voice' | 'fallback' | '';
  dishSaid: string;
  dishSrc: string;
  events: NotebookEvent[];
  report: boolean;
  ideas: Partial<Record<FilmId, IdeaInfo>>;
}

export interface DishResolution {
  dish_id: string | null;
  /** True when the story already existed (tile or cache) before this answer. */
  cached: boolean;
  provider?: string;
  /** The dish as the AI heard it (backend): shown before its story is loaded. */
  name?: string;
  region?: string;
}

export interface ProfileResult {
  profile: DishProfile;
  /** `category`: a new dish's own story is still being written, so the nearest seed story stands in. */
  source: 'seed' | 'cache' | 'generated' | 'category';
}

/** Where answers are understood. Offline: keyword matcher + seed stories. Phase 3: backend AI. */
export interface Resolver {
  mapDish(text: string, inputMode: InputMode): Promise<DishResolution>;
  mapIdea(args: {
    dishId: string;
    stop: string;
    tried: PathKey[];
    text: string;
    inputMode: InputMode;
  }): Promise<IdeaMatch & { provider?: string }>;
  loadProfile(dishId: string): Promise<ProfileResult | null>;
}
