import type { BarSegment, DishProfile, Money } from './types';

// The money model from rule_contract.json. Every rupee the user sees is computed here.
export const COMMISSION_RATE = 0.25;
export const OFFER_RATE = 0.1;
export const PACK_WRONG = 15;
export const PACK_RIGHT = 10;
export const GAS = 8;

export const comm = (p: number): number => Math.round(p * COMMISSION_RATE);
export const off = (p: number): number => Math.round(p * OFFER_RATE);

export function money(d: Pick<DishProfile, 'P' | 'S' | 'Pc' | 'qty'>): Money {
  const A = d.P - d.S - comm(d.P) - PACK_WRONG - off(d.P) - GAS;
  const B = d.P - d.S - comm(d.P) - PACK_RIGHT - GAS;
  const C = d.Pc - d.S - comm(d.Pc) - PACK_WRONG - off(d.Pc) - GAS;
  const qC = Math.round(d.qty * 1.25);
  const thought = (d.P - d.S) * d.qty;
  return { A, B, C, qC, thought, Am: A * d.qty, Bm: B * d.qty, Cm: C * qC, gap: d.P - d.S };
}

/** The contract's must_hold checks. Returns the list of failed checks (empty = ok). */
export function moneyProblems(m: Money): string[] {
  const out: string[] = [];
  if (!(0 < m.C && m.C < m.A && m.A < m.B)) out.push('0 < C < A < B');
  if (!(m.B >= 20)) out.push('B >= 20');
  if (!(m.thought >= 2 * m.Am)) out.push('thought_month >= 2 * A_month');
  return out;
}

/** Cost bar segments for a p3 path card (widths as % of price). */
export function costBar(
  price: number,
  cost: number,
  offer: number,
  dabba: number = PACK_WRONG,
): BarSegment[] {
  const parts: [string, number][] = [
    ['#2E1A47', cost],
    ['#7A1FE0', comm(price)],
    ['#B38AF0', dabba],
    ['#DCC6F8', offer],
    ['#9A97A6', GAS],
  ];
  const left = price - parts.reduce((a, b) => a + b[1], 0);
  return parts
    .concat([['#12A160', Math.max(left, 0)]])
    .filter((x) => x[1] > 0)
    .map((x, i) => ({ c: x[0], w: ((x[1] / price) * 100).toFixed(2) + '%', d: (i * 0.1).toFixed(2) + 's' }));
}
