import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open, quietIn, runUntil } from './helpers';

const phoneOnly = (name: string) => test.skip(name === 'desktop', 'phone screen test');

test.describe('phone screen', () => {
  // eslint-disable-next-line no-empty-pattern -- playwright needs the fixtures argument first
  test.beforeEach(({}, info) => phoneOnly(info.project.name));

  for (const user of [1, 2] as const) {
    test(`demo user ${user} finishes, with a screenshot of each state`, async ({ page }, info) => {
      await open(page, `/?demo=${user}`);
      await runUntil(page, (v) => v.mode === 'done' && !v.busy, { shots: { info, prefix: `user${user}` } });
      await expect(page.getByText('Safar poora!')).toBeVisible();
      const finishLine =
        user === 1 ? /Shabaash! Aapne video bahut achhe se samjha/ : /Badhiya! Ek jagah atke the/;
      await expect(page.getByTestId('tray').getByText(finishLine)).toBeVisible();
      if (user === 2) await expect(page.getByText(/Dosa ki kahani/).first()).toBeVisible();
      // the end user never sees the notebook, the report or exam words
      const body = await page.locator('body').innerText();
      expect(body).not.toMatch(/notebook|creator report|\b(galat|wrong|sahi jawab|score|marks)\b/i);
    });
  }

  test('Kuch aur → "Main ghar pe dosa banata hoon" → the dosa story', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('button', { name: /skip/i }).click();
    await quietIn(page, 'dish');
    await page.getByRole('button', { name: /Kuch aur/ }).click();
    await runUntil(page, async () => page.getByLabel('Apna jawab likho').isVisible());
    await page.getByLabel('Apna jawab likho').fill('Main ghar pe dosa banata hoon');
    await page.getByRole('button', { name: 'Bhejo' }).click();
    await expect(page.getByText(/Aapne kaha/)).toBeVisible();
    await expect(page.getByText(/samjha → Dosa/)).toBeVisible();
    await quietIn(page, 'ask');
    await expect(page.getByText(/Dosa ki kahani/).first()).toBeVisible();
  });

  test('apna idea "8–10 dabbe…" → path A with the user\'s own numbers', async ({ page }) => {
    await open(page, '/');
    await page.getByRole('button', { name: /skip/i }).click();
    await quietIn(page, 'dish');
    await page.getByRole('button', { name: /Mithai/ }).click();
    await quietIn(page, 'ask');
    await page.getByRole('button', { name: /Apna idea bolo/ }).click();
    await runUntil(page, async () => page.getByLabel('Apna jawab likho').isVisible());
    await page.getByLabel('Apna jawab likho').fill('8–10 dabbe karke padosiyon se review lete hain');
    await page.getByRole('button', { name: 'Bhejo' }).click();
    await expect(page.getByText(/Raasta A .*aapke number: 8–10/)).toBeVisible();
    await quietIn(page, 'film');
    await page.getByRole('button', { name: /Raaste ka video dekho/ }).click();
    const player = page.getByRole('dialog', { name: 'Raaste ka video' });
    await expect(player.getByText(/Aapka idea:/)).toBeVisible();
    await expect(player.getByText(/8–10/).first()).toBeVisible();
    const close = player.getByRole('button', { name: 'Video band karo' });
    await expect(close).toBeFocused();
    // Tab stays inside the open player
    for (let k = 0; k < 6; k++) await page.keyboard.press('Tab');
    expect(await player.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(player).toBeHidden();
    // focus comes back into the coach, not to <body>
    expect(await page.evaluate(() => document.activeElement?.closest('[data-phase]') != null)).toBe(true);
  });

  test('"Aur videos dekho" and the close button go to the video list', async ({ page }) => {
    await open(page, '/?demo=1');
    await runUntil(page, (v) => v.mode === 'done' && !v.busy);
    await page.getByRole('button', { name: /Aur videos dekho/ }).click();
    await expect(page.getByRole('heading', { name: 'Up next' })).toBeVisible();
    await page.goto('/');
    await page.getByRole('button', { name: /skip/i }).click();
    await quietIn(page, 'dish');
    await page.getByRole('button', { name: 'Band karo', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Up next' })).toBeVisible();
    await expect(page.getByText(/Safar wahin ruka hai/)).toBeVisible();
  });

  test('accessibility: no serious axe issues, touch targets ≥ 44 px', async ({ page }) => {
    // check the settled screen: entry fades run on the real clock and would be caught half-transparent
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/');
    await page.getByRole('button', { name: /skip/i }).click();
    for (const mode of ['dish', 'ask']) {
      if (mode === 'ask') await page.getByRole('button', { name: /Biryani/ }).click();
      await quietIn(page, mode);
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const bad = res.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical');
      expect(bad.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      const small = await page.locator('button:visible').evaluateAll((els) =>
        els
          .map((el) => ({
            name: el.getAttribute('aria-label') || el.textContent?.trim(),
            r: el.getBoundingClientRect(),
          }))
          .filter(({ r }) => r.height < 44 || r.width < 44)
          .map(({ name, r }) => `${name} ${Math.round(r.width)}×${Math.round(r.height)}`),
      );
      expect(small).toEqual([]);
    }
  });

  test('reduced motion stops every animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/?demo=2');
    await runUntil(page, (v) => v.mode === 'ask' && !v.busy);
    const running = await page.evaluate(
      () =>
        [...document.querySelectorAll('*')].filter((el) => {
          const s = getComputedStyle(el);
          return s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.01;
        }).length,
    );
    expect(running).toBe(0);
  });
});

test('desktop /demo: user 2 fills the notebook and the creator report', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop layout');
  await open(page, '/demo');
  await page.getByRole('button', { name: /User 2/ }).click();
  await runUntil(page, (v) => v.mode === 'done' && !v.busy, { shots: { info, prefix: 'demo-user2' } });
  await page.clock.runFor(2000);
  await expect(page.getByText('CREATOR KE LIYE REPORT · AI SUMMARY')).toBeVisible();
  await expect(page.getByText(/"clip_watched"/)).toBeVisible();
  await expect(page.getByText(/"1:42 asli kharcha": "theek ho gaya"/)).toBeVisible();
  await page.screenshot({ path: info.outputPath('demo-user2-final.png'), animations: 'disabled' });
});
