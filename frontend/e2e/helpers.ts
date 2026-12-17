import { expect, type Page, type TestInfo } from '@playwright/test';

export interface CoachView {
  phase: string;
  mode: string;
  busy: boolean;
  /** Answer-tray buttons on screen (must be empty while Aman talks). */
  shown: string[];
}

/** The coach state the phone screen exposes as data-* attributes, read in one go with the tray buttons. */
export function view(page: Page): Promise<CoachView> {
  return page.evaluate(() => {
    const root = document.querySelector('[data-phase]');
    const tray = document.querySelector('[data-testid="tray"]');
    const shown = [...(tray?.querySelectorAll('button') ?? [])]
      .filter((b) => b.getClientRects().length > 0)
      .map((b) => b.getAttribute('aria-label') || b.textContent?.trim() || '');
    return {
      phase: root?.getAttribute('data-phase') ?? '',
      mode: root?.getAttribute('data-mode') ?? '',
      busy: root?.getAttribute('data-busy') === 'true',
      shown,
    };
  });
}

/** Open a page with a fake clock: the tests move time forward, so a 3-minute run takes seconds. */
export async function open(page: Page, url: string) {
  // no browser voice: every line runs on the caption timer, which the fake clock controls
  await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined }));
  await page.clock.install();
  await page.goto(url);
  await expect(page.locator('[data-phase]')).toBeVisible();
}

/**
 * Move the clock in small steps until `done` holds. On every step the hard rule is checked (no answer
 * buttons while Aman talks), and with `shots` a screenshot is saved each time the screen changes state.
 */
export async function runUntil(
  page: Page,
  done: (v: CoachView) => boolean | Promise<boolean>,
  opts: { maxMs?: number; shots?: { info: TestInfo; prefix: string } } = {},
) {
  const step = 300;
  let last = '';
  let n = 0;
  for (let t = 0; t < (opts.maxMs ?? 600_000); t += step) {
    const v = await view(page);
    if (v.busy) expect(v.shown, `buttons shown while Aman talks (${v.mode})`).toEqual([]);
    const key = `${v.phase}-${v.mode}`;
    if (opts.shots && key !== last && !v.busy) {
      last = key;
      const name = `${opts.shots.prefix}-${String(++n).padStart(2, '0')}-${key}.png`;
      await page.screenshot({ path: opts.shots.info.outputPath(name), animations: 'disabled' });
    }
    if (await done(v)) return v;
    await page.clock.runFor(step);
  }
  throw new Error(`timed out; last state ${JSON.stringify(await view(page))}`);
}

/** Wait (on the fake clock) until Aman is quiet in a given mode. */
export const quietIn = (page: Page, mode: string) =>
  runUntil(page, (v) => v.phase === 'coach' && v.mode === mode && !v.busy);
