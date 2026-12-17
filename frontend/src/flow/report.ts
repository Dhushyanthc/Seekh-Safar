// Creator report shown on /demo. Offline it uses this session + the SAMPLE aggregate from reference/examples;
// phase 3 replaces the aggregate lines with the backend's report (code numbers, AI words).
import type { SavedReport } from '../api/client';
import type { DishProfile } from '../story/types';
import type { CoachState } from './types';

export interface ReportLine {
  k: string;
  v: string;
}

const HOW: Record<string, string> = {
  solid: 'pehli baar mein sahi',
  fixed: 'galat raasta → video clip → khud sahi',
  shaky: 'do galat raaste ke baad sahi (kachcha)',
  misread: 'galat raasta, wahin ruk gaya',
};

export function sessionLine(s: CoachState, D: DishProfile): ReportLine {
  const how = (k: 'small' | 'cost') => HOW[s.concepts[k]] ?? 'nahi pahuncha';
  return {
    k: 'Is session:',
    v:
      (s.dishVia === 'voice' ? `“${s.dishSaid}” → ` : '') +
      `${D.name} ki kahani · 0:35 chhota shuru: ${how('small')} · 1:42 asli kharcha: ${how('cost')}.`,
  };
}

/** The backend's creator report (code numbers, AI words checked by code) as card lines. */
export function remoteLines(r: SavedReport): ReportLine[] {
  const rep = r.report;
  const lines: ReportLine[] = [
    {
      k: `Pichhle 7 din (${r.input.sessions} session${rep.low_data ? ', abhi kam data' : ''}):`,
      v: rep.headline,
    },
    ...rep.findings.map((f) => ({ k: `${f.timestamp} pe:`, v: f.text })),
  ];
  if (rep.audience) lines.push({ k: 'Log kya banate hain:', v: rep.audience });
  if (rep.suggestion) lines.push({ k: 'AI suggestion:', v: rep.suggestion });
  return lines;
}

/** SAMPLE aggregate (reference/examples/creator_report.lines.json). */
export const SAMPLE_REPORT_LINES: ReportLine[] = [
  {
    k: 'Pichhle 7 din (sample):',
    v: '1,285 viewers ne video poora dekha. 0:35 pe 18% atke, 1:42 pe 41% atke.',
  },
  {
    k: 'Sabse aam galti:',
    v: '“bach raha hai — aur orders lao” (1:42 ki 63% galtiyan). Log commission aur packing bhool jaate hain.',
  },
  {
    k: 'Log kya banate hain (sample):',
    v: 'Biryani 32% · Samose 23% · Mithai 16% · Dosa 7% · Momos 5% → isi se top-3 tiles.',
  },
  {
    k: 'AI suggestion:',
    v: 'Video mein 1:42 pe commission + packing ka hisaab screen pe likh ke dikhao; ek pinned comment mein bhi.',
  },
];
