// The story road as data (port of renderVals' road section). Pure: state + story in, cards out.
import type { DecisionStop, FilmId, Films, Prop, Stop, BarSegment } from '../story/types';
import type { CoachState } from './types';

export interface RoadStart {
  kind: 'start';
  key: string;
  title: string;
}

export interface RoadCard {
  kind: 'card';
  key: string;
  right: boolean;
  /** Road curve from the previous card: x positions (34 = left lane, 66 = right lane). */
  fx: number;
  tx: number;
  roadC: string;
  wide: boolean;
  active: boolean;
  rewinding: boolean;
  border: string;
  bg: string;
  dotC: string;
  tagC: string;
  tag: string;
  title: string;
  line: string;
  badge: { text: string; bg: string; fg: string } | null;
  tries: { text: string; bg: string }[];
  bar: { segs: BarSegment[]; note: string } | null;
  film: {
    fid: FilmId;
    thumb: Prop[];
    thumbBg: string;
    seen: boolean;
    ok: boolean;
    openLabel: string;
  } | null;
  finish: { next: { title: string; why: string } } | null;
}

export type RoadItem = RoadStart | RoadCard;

const STATUS_BADGE: Record<string, [string, string, string]> = {
  solid: ['Samajh aaya', '#E3F5EC', '#0B5C38'],
  fixed: ['Theek ho gaya', '#EADCFD', '#4A0F94'],
  shaky: ['Kachcha', '#FFF1D6', '#7A4B00'],
};

export function nextVideo(missed: boolean): { title: string; why: string } {
  return missed
    ? { title: 'Pricing Ka Simple Formula', why: 'Jahan atke the, wahi pakka karne ke liye · 2 min' }
    : { title: 'Menu Kaise Banayein', why: 'Aman ka agla video · 2 min' };
}

export function buildRoad(
  s: CoachState,
  stops: Stop[],
  films: Films,
  dishName: string,
  missed: boolean,
): RoadItem[] {
  const road: RoadItem[] = [];
  let k = 0;
  let prevX = 34;
  const cur = stops[s.cur];
  s.nodes.forEach((n, idx) => {
    if (n.id === 'start') {
      road.push({
        kind: 'start',
        key: 'start',
        title: s.dish ? `Video pura · ${dishName} ki kahani` : 'Video pura · safar shuru',
      });
      prevX = 34;
      return;
    }
    const right = k % 2 === 0;
    k++;
    const x = right ? 66 : 34;
    const last = idx === s.nodes.length - 1;
    const active = last && s.mode !== 'done';
    const card: RoadCard = {
      kind: 'card',
      key: n.id,
      right,
      fx: prevX,
      tx: x,
      roadC: '#E4D2FA',
      wide: false,
      active,
      rewinding: s.rewinding === n.id,
      border: active ? '#7A1FE0' : '#E6E0F0',
      bg: '#fff',
      dotC: last ? '#7A1FE0' : '#B38AF0',
      tagC: '#6A16D0',
      tag: '',
      title: '',
      line: '',
      badge: null,
      tries: [],
      bar: null,
      film: null,
      finish: null,
    };
    prevX = x;

    if (n.id.startsWith('f:')) {
      const fid = n.id.slice(2) as FilmId;
      const q = stops.find((z) => z.id === fid.slice(0, 2)) as DecisionStop;
      const o = q.opts.find((z) => z.key === fid.slice(2))!;
      const seen = !!s.seen[fid];
      const inf = s.ideas[fid];
      const F = films[fid];
      Object.assign(card, {
        wide: true,
        tag: inf ? `AAPKA IDEA → RAASTA ${o.key}` : `RAASTA ${o.key} · VIDEO`,
        title: inf ? `Aapka idea: ${inf.short}` : `Agar: ${o.short}`,
        line: seen ? (inf ? inf.res : o.res) : 'Dabao — dekho is raaste pe kya hota hai.',
        tagC: seen ? (o.ok ? '#0B5C38' : '#8A5300') : '#6A16D0',
        roadC: seen ? (o.ok ? '#BFE6D0' : '#F5D39B') : '#E4D2FA',
        dotC: seen ? (o.ok ? '#12A160' : '#E09A1A') : '#7A1FE0',
        bg: seen ? (o.ok ? '#F6FCF8' : '#FFFAF1') : '#fff',
        border: active ? '#7A1FE0' : seen ? (o.ok ? '#BFE6D0' : '#F3DDB5') : '#E6E0F0',
        badge: seen
          ? o.ok
            ? { text: 'Kaam bana', bg: '#E3F5EC', fg: '#0B5C38' }
            : { text: 'Nuksaan', bg: '#FFF1D6', fg: '#7A4B00' }
          : null,
        bar: seen && o.bar ? { segs: o.bar, note: o.note ?? '' } : null,
        film: {
          fid,
          thumb: F[0]!.props,
          thumbBg: F[0]!.bg,
          seen,
          ok: o.ok,
          openLabel: `Video kholo: agar ${o.short}`,
        },
      });
    } else if (n.id === 'end') {
      const q = (cur && cur.kind === 'decision' ? cur : stops[0]) as DecisionStop;
      Object.assign(card, {
        tag: 'RAASTA KHATAM',
        tagC: '#8A5300',
        title: 'Raasta yahin khatam',
        line: `Video ${q.clipLabel} ek baar dobara dekho — kal Aman ek chhota sawaal bhejega.`,
        border: '#F3DDB5',
        bg: '#FFFAF1',
        dotC: '#E09A1A',
        active: false,
        finish: { next: nextVideo(true) },
      });
    } else {
      const q = stops.find((z) => z.id === n.id)!;
      Object.assign(card, { tag: q.tag, title: q.title, line: q.line });
      if (q.kind === 'decision') {
        const tr = s.tries[q.id] ?? [];
        if (!tr.length) card.line = 'Faisla lo — upar Aman ke paas 3 raaste.';
        else {
          const shown = tr.filter((j) => s.nodes.some((z) => z.id === 'f:' + q.id + q.opts[j]!.key));
          card.line = shown.length ? 'Aapka raasta:' : 'Faisla lo — upar Aman ke paas raaste.';
          card.tries = shown.map((j) => ({
            text: (q.opts[j]!.ok ? '✓ ' : '✗ ') + q.opts[j]!.short,
            bg: q.opts[j]!.ok ? '#EAF7F0' : '#FFF4E0',
          }));
          const b = STATUS_BADGE[s.concepts[q.rule]];
          if (b) card.badge = { text: b[0], bg: b[1], fg: b[2] };
        }
      }
      if (q.kind === 'finish') {
        Object.assign(card, { border: '#B57BF5', bg: '#FBF8FF', dotC: '#12A160', active: false });
        card.finish = { next: nextVideo(missed || s.ended) };
      }
    }
    road.push(card);
  });
  return road;
}
