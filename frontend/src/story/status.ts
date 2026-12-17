// Statuses per rule (port of the prototype's afterFilm/ST). Notebook-only labels; never shown to the user.
import type { DecisionStop } from './types';

export type Status = 'idle' | 'shown' | 'checking' | 'solid' | 'fixed' | 'shaky' | 'misread';

/** Labels written into the AI notebook (prototype notebook() ST map). */
export const NOTEBOOK_LABEL: Record<Status, string> = {
  idle: 'abhi nahi',
  shown: 'road pe dikhaya',
  checking: 'faisla baaki',
  solid: 'samajh aaya',
  misread: 'galat raasta',
  fixed: 'theek ho gaya',
  shaky: 'kachcha',
};

/** Count the wrong paths tried so far at a decision. `tries` holds option indexes in the order picked. */
export function wrongTries(stop: DecisionStop, tries: number[]): number {
  return tries.filter((j) => stop.opts[j] && !stop.opts[j]!.ok).length;
}

/** Status once the user reaches the right path: 0 wrong → solid, 1 → fixed, 2+ → shaky. */
export function statusOnRight(wrongs: number): Status {
  return wrongs === 0 ? 'solid' : wrongs === 1 ? 'fixed' : 'shaky';
}

/** Status of a decision rule from its tries: the latest pick decides (a wrong latest pick is `misread`). */
export function decisionStatus(stop: DecisionStop, tries: number[]): Status {
  if (!tries.length) return 'idle';
  const last = stop.opts[tries[tries.length - 1]!];
  return last?.ok ? statusOnRight(wrongTries(stop, tries)) : 'misread';
}

/** True when any decision had a wrong pick: picks the finish line. */
export function hadMistake(stops: DecisionStop[], tries: Record<string, number[]>): boolean {
  return stops.some((s) => wrongTries(s, tries[s.id] ?? []) > 0);
}

export const FINISH_HEAD = {
  clean: ['Shabaash! Aapne video bahut achhe se samjha. ', 'शाबाश! आपने वीडियो बहुत अच्छे से समझा। '],
  missed: ['Badhiya! Ek jagah atke the, par ab woh bhi clear. ', 'बढ़िया! एक जगह अटके थे, पर अब वो भी क्लियर। '],
} as const;
