import {expect, test} from '@playwright/test';

test.use({viewport: {width: 390, height: 844}});

test('a failed artwork import leaves the menu, gallery and other labs usable', async ({page}) => {
  await page.route('**/js/labs/workshop-art.js', route => route.abort());
  const blocked = page.waitForEvent('requestfailed', req => req.url().endsWith('/workshop-art.js'));
  await page.goto('/#workshop');
  await blocked;
  await expect(page.locator('#loop .view img')).toBeVisible();
  await expect(page.locator('#loop .controls')).toBeHidden();
  await expect(page.locator('#loop .controls')).toHaveCSS('display', 'none');
  await expect(page.locator('#loop .say')).toHaveText('Try a flawed part.');
  await page.locator('#brahmanda button.gallery-open').click();
  await expect(page.locator('#screen-list button')).toHaveCount(12);
  await page.keyboard.press('Escape');
  await page.locator('#menu').click();
  await page.locator('#sections [href="#build"]').click();
  await expect(page).toHaveURL('/#build');
  await page.locator('#bench > summary').click();
  await page.locator('#circuit').scrollIntoViewIfNeeded();
  await page.locator('#circuit [data-act="ph"]').click();
  await expect(page.locator('#circuit .say')).toHaveText('The pH signal travels to the screen.');
});

test('the retired rhythm experiment leaves the live labs usable', async ({page}) => {
  const requests = [];
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.goto('/#rhythm');
  await expect(page).toHaveURL('/#build');
  await expect(page.locator('#rhythm')).toHaveCount(0);
  expect(requests.some(path => /rhythm|pattern|observatory/i.test(path))).toBe(false);
  await page.locator('#bench > summary').click();
  await page.locator('#circuit').scrollIntoViewIfNeeded();
  await page.locator('#circuit [data-act="ph"]').click();
  await expect(page.locator('#circuit .say')).toHaveText('The pH signal travels to the screen.');
  await page.locator('#workshop > summary').click();
  await page.locator('#loop').scrollIntoViewIfNeeded();
  await expect(page.locator('#loop .controls')).toBeVisible();
  await expect(page.locator('#observatory, [data-beat], [data-lab="rhythm"], .sign-observatory')).toHaveCount(
    0,
  );
  expect(requests.some(path => /rhythm|pattern|observatory/i.test(path))).toBe(false);
});

test('the plain links survive a failed menu or gallery script', async ({page}) => {
  await page.route('**/js/menu.js', route => route.abort());
  await page.route('**/js/gallery.js', route => route.abort());
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#sections a:visible')).toHaveCount(4);
  for (const id of ['bench', 'workshop', 'helpdesk']) await page.locator(`#${id} > summary`).click();
  await expect(page.locator('.shots a:visible')).toHaveCount(27);
  await expect(page.locator('#brahmanda .frame a.button-main')).toHaveAttribute(
    'href',
    'https://datareaper247.github.io/brahmanda/',
  );
  await page.locator('#sections [href="#work"]').click();
  await expect(page.locator('#work h2')).toBeInViewport();
});

test('work and error pages skip the home labs and viewer', async ({page}) => {
  const scripts = [];
  page.on('request', req => {
    if (req.resourceType() === 'script') scripts.push(new URL(req.url()).pathname);
  });
  await page.goto('/work/#try-it');
  await expect(page.locator('#try-it .controls')).toBeVisible();
  await page.goto('/missing-page');
  await page.waitForLoadState('networkidle');
  expect(scripts).toContain('/js/conveyor.js');
  expect(scripts.filter(path => path.startsWith('/js/labs/') && !path.endsWith('/pixels.js'))).toEqual([]);
  expect(scripts).not.toContain('/js/gallery.js');
});

test('the circuit loads on demand when the electronics bench opens', async ({page}) => {
  const scripts = [];
  page.on('request', req => {
    if (req.resourceType() === 'script') scripts.push(new URL(req.url()).pathname);
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(scripts).not.toContain('/js/labs/circuit.js');
  await page.locator('#bench > summary').click();
  await page.locator('#circuit').scrollIntoViewIfNeeded();
  await expect(page.locator('#circuit .controls')).toBeVisible();
  expect(scripts).toContain('/js/labs/circuit.js');
  expect(scripts).not.toContain('/js/conveyor.js');
});

test('loading drawings for keyboard navigation keeps the gallery in place', async ({page}) => {
  await page.goto('/#work');
  const picture = page.locator('#brahmanda .view-open');
  await expect(picture).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const position = () => picture.evaluate(link => link.getBoundingClientRect().top + window.scrollY);
  const before = await position();
  await picture.scrollIntoViewIfNeeded();
  await page.keyboard.press('Tab');
  await expect(page.locator('#loop .controls')).not.toHaveAttribute('hidden');
  expect(Math.abs((await position()) - before)).toBeLessThan(2);
});

test('mobile smoke test for the demo, pause controls and gallery', async ({page}) => {
  await page.goto('/');
  await page.locator('.hero-links [href="work/#try-it"]').click();
  await expect(page.locator('#try-it .controls')).toBeVisible();
  await page.locator('.page-head .motion-toggle').click();
  await expect(page.locator('.credits .motion-toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#try-it [data-act="twice"]').click();
  await expect(page.locator('#try-it .totals')).toHaveText(
    'Shipped: 1. Billed: 1. Waiting: 0. Repeats ignored: 1.',
  );
  await page.locator('#menu').click();
  await page.locator('#sections a[href="../#work"]').click();
  await expect(page).toHaveURL('/#work');
  await page.locator('#brahmanda .view-open').click();
  await expect(page.locator('#count')).toHaveText('3 / 12');
  await page.getByRole('button', {name: 'Close gallery'}).click();
  await expect(page.locator('#gallery')).toBeHidden();
});
