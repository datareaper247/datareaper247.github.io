import {expect, test} from '@playwright/test';

test.use({viewport: {width: 1280, height: 720}, reducedMotion: 'no-preference'});

test('parcels still move when just the controls are on screen', async ({page}) => {
  await page.goto('/work/#try-it');
  const toy = page.locator('#try-it');
  await expect(toy.locator('.controls')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await toy.locator('.bar').evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top + 8));
  await expect(toy.locator('canvas')).not.toBeInViewport();
  await expect(toy.locator('.controls')).toBeInViewport({ratio: 1});
  await toy.locator('[data-act="send"]').click();
  await expect(toy.locator('canvas')).not.toBeInViewport();
  await expect(toy.locator('.totals')).toHaveText('Shipped: 1. Billed: 1. Waiting: 0. Repeats ignored: 0.');
});

test('a slow frame rate preserves parcel timing and both scans', async ({page}) => {
  await page.clock.install({time: new Date('2026-12-28T12:00:00Z')});
  await page.goto('/work/#try-it');
  const toy = page.locator('#try-it');
  await expect(toy.locator('.controls')).toBeVisible();
  await expect(toy.locator('canvas')).toBeInViewport();
  await page.clock.pauseAt(new Date('2026-12-28T12:01:00Z'));
  await toy.locator('[data-act="break"]').click();
  await toy.locator('[data-act="twice"]').click();
  // One animation frame every half second, including a frame to start the clock.
  for (let i = 0; i < 7; i++) await page.clock.fastForward(500);
  const totals = toy.locator('.totals');
  await expect(totals).toHaveText('Shipped: 1. Billed: 0. Waiting: 1. Repeats ignored: 0.');
  await toy.locator('[data-act="break"]').click();
  await expect(totals).toHaveText('Shipped: 1. Billed: 1. Waiting: 0. Repeats ignored: 1.');
});
