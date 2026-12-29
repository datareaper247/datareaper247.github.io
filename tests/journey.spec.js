import {expect, test} from '@playwright/test';

// With macOS WebKit’s default keyboard settings, Option-Tab includes links and buttons.
function pressTab(page, backwards = false) {
  const webkitOnMac =
    process.platform === 'darwin' && page.context().browser().browserType().name() === 'webkit';
  return page.keyboard.press(`${backwards ? 'Shift+' : ''}${webkitOnMac ? 'Alt+' : ''}Tab`);
}

// Use the real tab order so a visible link with tabindex="-1" also fails this check.
async function tabTo(page, target, limit = 12) {
  await expect(target).toBeVisible();
  for (let i = 0; i < limit; i++) {
    await pressTab(page);
    if (await target.evaluate(element => element === document.activeElement)) return;
  }
  await expect(target).toBeFocused();
}

// A fragment can be in the viewport but covered by the sticky header or phone index.
async function expectClearLanding(target) {
  await expect(target).toBeInViewport();
  await expect
    .poll(() =>
      target.evaluate(element => {
        const {left, top, width} = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(left + width / 2, top + 2));
      }),
    )
    .toBe(true);
}

test('the town sign stays below the introduction on short laptop screens', async ({page}) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 800],
    [1536, 864],
    [1920, 900],
  ]) {
    await page.setViewportSize({width, height});
    const gap = await page.locator('.hero').evaluate(hero => {
      const bottoms = [...hero.querySelectorAll('.hero-words > *')].map(
        item => item.getBoundingClientRect().bottom,
      );
      const tops = [...hero.querySelectorAll('.sign')].map(sign => sign.getBoundingClientRect().top);
      return Math.min(...tops) - Math.max(...bottoms);
    });
    expect.soft(gap, `${width} × ${height} clearance in pixels`).toBeGreaterThanOrEqual(0);
  }
});

test('the introduction connects breadth, ownership and the Atlas prototype', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 720});
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const intro = page.locator('.hero-words');
  await expect(intro.locator('h1')).toContainText(/software behind.*online orders and returns/s);
  await expect(intro.locator('.hero-intro')).toContainText(
    /Senior Software Engineer.*acting technical lead at ReBound/i,
  );
  await expect(intro.locator('.hero-history')).toContainText(
    /enterprise applications.*global e-commerce.*distributed systems supporting millions of returns/s,
  );
  await expect(intro).toContainText('Spring Boot');
  await expect(page.locator('#compass')).toContainText('soldering iron');
  await expect(intro.locator('.hero-result')).toContainText('shape the First Mile roadmap');
  await expect(page.locator('.hero-tools .motion-toggle')).toBeInViewport({ratio: 1});
  const atlas = intro.getByRole('link', {name: /Atlas.*prototype/});
  await expect(atlas).toBeInViewport({ratio: 1});
  await tabTo(page, atlas);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/work/#atlas');
  await expectClearLanding(page.locator('#atlas h4'));
  await expect(page.locator('#atlas .lead')).toContainText('existing permissions');
});

test('the town sign leads to nine approved work highlights', async ({page}) => {
  await page.goto('/');
  await page.locator('.sign-route').click();
  await expect(page).toHaveURL('/#work');
  await expectClearLanding(page.locator('#work h2'));
  const cards = page.locator('#work .strengths > li > a:visible');
  await expect(cards).toHaveCount(9);
  const links = await cards.evaluateAll(items => items.map(item => item.pathname + item.hash));
  const titles = await cards.evaluateAll(items =>
    items.map(item => item.querySelector('strong').textContent.trim()),
  );
  await expect(page.locator('#road a[href="work/#coordination"]')).toBeVisible();
  expect(titles).toEqual([
    'Setting the First Mile roadmap',
    'Adding carriers without rewriting the workflow',
    'Which carriers serve this location?',
    'Reducing monthly billing effort',
    'Storefront and shopping cart features',
    'International checkout and payments',
    'Protecting checkout from bots',
    'Connecting the store to its partners',
    'From fortnightly releases to daily deployments',
  ]);
  expect(links.sort()).toEqual([
    '/work/#billing',
    '/work/#commerce',
    '/work/#coordination',
    '/work/#enterprise-integrations',
    '/work/#integrations',
    '/work/#labels',
    '/work/#releases',
    '/work/#routing',
    '/work/#storefront',
  ]);
  await expect(cards.filter({hasText: 'Setting the First Mile roadmap'})).toContainText('6+ engineers');
  await expect(cards.filter({hasText: 'Connecting the store to its partners'})).toContainText('SAP Commerce');
});

test('the archive opens with four experience cards and keeps the motion control clear of the title', async ({
  page,
}) => {
  await page.setViewportSize({width: 320, height: 640});
  await page.goto('/work/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.page-head .motion-toggle')).toBeVisible();
  const titleRight = await page.locator('h1').evaluate(title => {
    const range = document.createRange();
    range.selectNodeContents(title);
    return range.getBoundingClientRect().right;
  });
  const button = await page.locator('.page-head .motion-toggle').boundingBox();
  expect(titleRight).toBeLessThan(button.x);
  const links = page.getByRole('navigation', {name: 'Experience areas'}).getByRole('link');
  expect(await links.evaluateAll(items => items.map(item => item.hash))).toEqual([
    '#technical-leadership',
    '#commercial',
    '#carrier-integrations-and-reliability',
    '#agentic',
  ]);
  await tabTo(page, links.filter({hasText: 'AI and developer tools'}));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/work/#agentic');
  await expectClearLanding(page.locator('#agentic h2'));
  await expect(page.locator('#atlas .lead')).toContainText('existing permissions');
});

test('keyboard navigation through the phone menu lands on the same highlights', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await page.goto('/');
  await expect(page.locator('.hero-links a[href="#work"]')).toBeInViewport({ratio: 1});
  await expect(page.locator('.hero-links a[href$="work/#try-it"]')).toBeInViewport({ratio: 1});
  const menu = page.locator('#menu');
  await tabTo(page, menu);
  await page.keyboard.press('Enter');
  await tabTo(page, page.locator('#sections a[href$="#work"]'));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/#work');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#work')).toBeFocused();
  await expectClearLanding(page.locator('#work h2'));
});

test('both shortcuts are accessible in the phone introduction', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/');
  const intro = page.locator('.hero-words');
  const highlights = intro.getByRole('link', {name: 'Selected work'});
  const demo = intro.getByRole('link', {name: 'Try the parcel demo'});
  await expect(highlights).toBeInViewport({ratio: 1});
  await expect(demo).toBeInViewport({ratio: 1});
  await highlights.click();
  await expect(page).toHaveURL('/#work');
  await expectClearLanding(page.locator('#work h2'));
  await page.goBack();
  await demo.click();
  await expect(page).toHaveURL('/work/#try-it');
  await expectClearLanding(page.locator('#try-it h4'));
});

test('the first two labs show their work on a small phone before opening', async ({page}) => {
  await page.setViewportSize({width: 320, height: 568});
  await page.goto('/#build');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('#build details[open]')).toHaveCount(0);
  for (const [id, evidence] of [
    ['workshop', 'Langfuse'],
    ['bench', 'hydroponic garden'],
  ]) {
    const summary = page.locator(`#${id} > summary`);
    await expect(summary.locator('span')).toContainText(evidence);
    await expect(summary.locator('span')).toBeVisible();
    await expect(summary).toBeInViewport({ratio: 1});
  }
  const lab = page.locator('#workshop > summary');
  await lab.press('Enter');
  await expect(page.locator('#loop .controls')).toBeVisible();
  await expect(page.locator('#home-lab a[href$="/independent-ci-verification"]')).toBeVisible();
  await lab.press('Space');
  await expect(page.locator('#loop')).toBeHidden();
});

test('a direct project link opens its native drawer', async ({page}) => {
  await page.goto('/#phone-lessons');
  const drawer = page.locator('#helpdesk');
  await expect(drawer).toHaveAttribute('open', '');
  await expect(page.locator('#phone-lessons')).toBeInViewport();
  await expect(page.locator('#phone-lessons .view img').first()).toBeVisible();
});

test('all 25 stories, the agent lab and parcel demo remain indexed', async ({page}) => {
  await page.goto('/#work');
  await page.locator('#work').getByRole('link', {name: 'All 25 work stories'}).click();
  await expect(page).toHaveURL('/work/');
  const stories = page.locator('article.story:visible');
  await expect(stories).toHaveCount(25);
  const ids = await stories.evaluateAll(items => items.map(item => '#' + item.id));
  expect(new Set(ids).size).toBe(25);
  await expect(page.locator('#agent-lab.experiment')).toHaveCount(1);
  for (const index of ['.index', '.index-line']) {
    const links = await page.locator(`${index} a`).evaluateAll(items => items.map(item => item.hash));
    expect(links).toEqual(expect.arrayContaining([...ids, '#agent-lab', '#try-it']));
  }
  await page.locator('.page-head').getByRole('link', {name: 'work highlights'}).click();
  await expect(page).toHaveURL('/#work');
  await expectClearLanding(page.locator('#work h2'));
});

test('the home demo link lands on an indexed example with keyboard controls', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  const demo = page.locator('.hero-words').getByRole('link', {name: 'Try the parcel demo'});
  await tabTo(page, demo, 16);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/work/#try-it');
  await expectClearLanding(page.locator('#try-it'));
  await expect(page.locator('.index a[aria-current="location"]')).toHaveAttribute('href', '#try-it');
  const toggle = page.locator('#try-it [data-act="break"]');
  await tabTo(page, toggle, 3);
  await page.keyboard.press('Space');
  await pressTab(page, true);
  await expect(page.locator('#try-it [data-act="twice"]')).toBeFocused();
  await page.keyboard.press('Enter');
  const totals = page.locator('#try-it .totals');
  await expect(totals).toContainText('Shipped: 1. Billed: 0. Waiting: 1.');
  await pressTab(page);
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Space');
  await expect(totals).toHaveText('Shipped: 1. Billed: 1. Waiting: 0. Repeats ignored: 1.');
});

test('the phone index opens the demo and names it while the visitor plays', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/work/');
  const summary = page.locator('.index-line summary');
  await summary.click();
  const demo = page.locator('.index-line a[href="#try-it"]');
  await tabTo(page, demo, 48);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/work/#try-it');
  await expect(page.locator('.index-line')).not.toHaveAttribute('open');
  await expectClearLanding(page.locator('#try-it'));
  await expect(summary).toHaveText(/parcel/i);
  await expect(demo).toHaveAttribute('aria-current', 'location');
});

test('a direct demo link lands below the sticky index on a landscape phone', async ({page}) => {
  await page.setViewportSize({width: 844, height: 390});
  await page.goto('/work/#try-it');
  await expectClearLanding(page.locator('#try-it h4'));
  await expect(page.locator('.index-line a[aria-current="location"]')).toHaveAttribute('href', '#try-it');
});

test('small phones show the full result and clock flag', async ({page}) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [375, 667],
    [390, 844],
    [768, 1024],
  ]) {
    await page.setViewportSize({width, height});
    await expect(page.locator('.hero-result')).toBeInViewport({ratio: 1});
    await expect(page.locator('.hero-result')).toContainText('First Mile roadmap');
    for (const name of ['Selected work', 'Try the parcel demo']) {
      await expect(page.locator('.hero-links').getByRole('link', {name})).toBeInViewport({ratio: 1});
    }
    const box = await page.locator('.pin-flag').boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(75);
  }
});
