// The AI notebook: what gets stored for one session, in the prototype's exact shape (reference/examples).
import { NOTEBOOK_LABEL } from '../story/status';
import { storyKey } from '../story/buildStory';
import type { DishProfile } from '../story/types';
import type { CoachState } from './types';

export interface Notebook {
  session: string;
  video: string;
  personalise:
    | {
        asked: string;
        tiles: string;
        answer: string;
        ai_mapped_to: string;
        region: string;
        story_key: string;
        story: string;
      }
    | string;
  events: CoachState['events'];
  rules: Record<string, string>;
  creator_report?: string;
}

export function notebook(s: CoachState, sessionId: string, D: DishProfile, tilesLine: string): Notebook {
  const nb: Notebook = {
    session: sessionId,
    video: 'ghar-se-food-business@v3 · Aman',
    personalise: s.dish
      ? {
          asked: 'Aap kya achha banate ho?',
          tiles: tilesLine,
          answer: s.dishVia === 'tile' ? 'tile: ' + (s.dish === 'snacks' ? 'Snacks' : D.name) : s.dishSaid,
          ai_mapped_to: s.dish,
          region: D.region,
          story_key: storyKey(s.dish),
          story: s.dishSrc,
        }
      : 'jawab ka intezaar',
    events: s.events,
    rules: {
      '0:35 chhota shuru': NOTEBOOK_LABEL[s.concepts.small],
      '1:05 signature dish': NOTEBOOK_LABEL[s.concepts.signature],
      '1:42 asli kharcha': NOTEBOOK_LABEL[s.concepts.cost],
      '2:10 apna channel': NOTEBOOK_LABEL[s.concepts.channel],
    },
  };
  if (s.report) nb.creator_report = 'saved → reports/ghar-se-food-business.json';
  return nb;
}

/** Pretty JSON with one event per line (prototype notebook() formatting). */
export function formatNotebook(nb: Notebook): string {
  const j1 = (o: unknown) => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "');
  const out = ['{'];
  const top = Object.keys(nb) as (keyof Notebook)[];
  top.forEach((k, i) => {
    const v = nb[k];
    const c = i < top.length - 1 ? ',' : '';
    if (Array.isArray(v)) {
      if (!v.length) return void out.push(`  "${k}": []${c}`);
      out.push(`  "${k}": [`);
      v.forEach((e, n) => out.push('    ' + j1(e) + (n < v.length - 1 ? ',' : '')));
      out.push('  ]' + c);
    } else if (v && typeof v === 'object') {
      out.push(`  "${k}": {`);
      const ks = Object.keys(v);
      ks.forEach((kk, n) =>
        out.push(`    "${kk}": ` + j1((v as Record<string, unknown>)[kk]) + (n < ks.length - 1 ? ',' : '')),
      );
      out.push('  }' + c);
    } else out.push(`  "${k}": ` + j1(v) + c);
  });
  out.push('}');
  return out.join('\n');
}
