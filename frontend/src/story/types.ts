// Shapes shared by the story engine. They mirror reference/schemas and reference/stories.

export type Pair = [roman: string, devanagari: string];

export interface DishVisuals {
  a1: string;
  a1b: string;
  msgs: string;
  chat: [string, string];
  rep: string;
  b1: string;
  b1b: string;
  sold: string;
  soldb: string;
  bw: string;
  c1: string;
  c2: string;
}

/** A dish profile: the only per-dish input. Written by hand (seed) or by the AI (validated by code). */
export interface DishProfile {
  id: string;
  name: string;
  hi: string;
  region: string;
  item: string;
  itemHi: string;
  itemShort: string;
  sells: string;
  sellsHi: string;
  unit: string;
  unitHi: string;
  unitPl: string;
  unitPlHi: string;
  P: number;
  S: number;
  Pc: number;
  qty: number;
  sampleOf: string;
  sampleHi: string;
  sig: string;
  sigHi: string;
  echo: string;
  echoHi: string;
  /** A: [label, short, said, result]; B and C add [wrong line roman, wrong line devanagari]. */
  o1: string[][];
  fA: Pair[];
  fB: Pair[];
  fC: Pair[];
  v: DishVisuals;
  /** [roman unit for Din 1 pieces, devanagari, roman "sold" verb (biki/bike)]. */
  p1_unit: [string, string, string];
}

export interface Money {
  A: number;
  B: number;
  C: number;
  qC: number;
  thought: number;
  Am: number;
  Bm: number;
  Cm: number;
  gap: number;
}

export interface BillLine {
  t: string;
  v: string;
  fw: number;
  col: string;
  top: string;
  bt: string;
}

export interface Prop {
  t: string;
  x: number;
  y: number;
  s?: number;
  a?: string;
  b?: string;
  c?: string;
  col?: string;
  lines?: BillLine[];
}

export interface Scene {
  sub: string;
  hi: string;
  bg: string;
  props: Prop[];
}

export type FilmId = 'p1A' | 'p1B' | 'p1C' | 'p3A' | 'p3B' | 'p3C';
export type Films = Record<FilmId, Scene[]>;

export interface BarSegment {
  c: string;
  w: string;
  d: string;
}

export type PathKey = 'A' | 'B' | 'C';

export interface PathOption {
  key: PathKey;
  label: string;
  ok: boolean;
  short: string;
  said: string;
  res: string;
  after?: string;
  afterHi?: string;
  bar?: BarSegment[];
  note?: string;
}

export type RuleId = 'small' | 'signature' | 'cost' | 'channel';

interface StopBase {
  id: string;
  tag: string;
  title: string;
  line: string;
}

export interface DecisionStop extends StopBase {
  kind: 'decision';
  rule: RuleId;
  clip: [number, number];
  clipLabel: string;
  ask: string;
  askHi: string;
  right: string;
  rightHi: string;
  rightAfter: string;
  rightAfterHi: string;
  opts: PathOption[];
}

export interface InfoStop extends StopBase {
  kind: 'info';
  rule: RuleId | null;
  say: string;
  sayHi: string;
}

export interface FinishStop extends StopBase {
  kind: 'finish';
  say: string;
  sayHi: string;
}

export type Stop = DecisionStop | InfoStop | FinishStop;

/** A demo "apna idea" phrase. `maps` is the option index it belongs to. */
export interface DemoIdea {
  said: string;
  maps: number;
  short: string;
  qty?: string;
  qtyHi?: string;
  n?: number;
}

export interface Story {
  story_key: string;
  dish: string;
  money: Money;
  stops: Stop[];
  films: Films;
  ideas: { p1: DemoIdea[]; p3: DemoIdea[] };
}
