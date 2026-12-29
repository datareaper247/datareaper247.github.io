import {readFileSync} from 'node:fs';
import {expect, test} from '@playwright/test';

const PAGES = ['/', '/work/'];
const WIDTHS = [320, 360, 390, 768, 900, 1024, 1240, 1440, 1728];

// Scrolls from top to bottom, so that everything lazy has had its turn.
async function readThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate(top => window.scrollTo({top, behavior: 'instant'}), y);
    await page.waitForTimeout(50);
  }
}

for (const path of PAGES) {
  for (const width of WIDTHS) {
    test(`${path} at ${width}px has no sideways scroll and no errors`, async ({page}) => {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on(
        'console',
        message => ['error', 'warning'].includes(message.type()) && errors.push(message.text()),
      );
      await page.setViewportSize({width, height: 900});
      await page.goto(path);
      await readThrough(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
      // Clipped content does not scroll sideways, so look for it too.
      const clipped = await page.$$eval('main :is(h1, h2, h3, h4, p, li)', elements =>
        elements
          .filter(element => element.getClientRects().length)
          .filter(
            element => element.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5,
          )
          .map(element => element.textContent.trim().slice(0, 60)),
      );
      expect(clipped).toEqual([]);
      // The header stays on one line at every width.
      expect(await page.locator('body > header').evaluate(header => header.offsetHeight)).toBeLessThanOrEqual(
        73,
      );
    });
  }

  test(`${path} links only to places that exist`, async ({page, request}) => {
    await page.goto(path);
    const links = await page.$$eval('a[href]', anchors => anchors.map(anchor => anchor.href));
    const origin = new URL(page.url()).origin;
    const local = [...new Set(links)].map(link => new URL(link)).filter(link => link.origin === origin);
    const documents = new Map();
    for (const link of local) {
      if (!documents.has(link.pathname)) {
        const response = await request.get(link.pathname);
        expect(response.status(), link.pathname).toBe(200);
        documents.set(link.pathname, await response.body());
      }
      const isPage = link.pathname.endsWith('/') || link.pathname.endsWith('.html');
      if (!link.hash || !isPage) continue;
      const id = decodeURIComponent(link.hash.slice(1));
      expect(documents.get(link.pathname).toString(), link.href).toContain(`id="${id}"`);
    }
  });
}

test('every page, the 404 included, shares one header', async ({page}) => {
  const headers = [];
  for (const path of [...PAGES, '/no/such/address']) {
    const response = await page.goto(path);
    expect(response.status(), path).toBe(PAGES.includes(path) ? 200 : 404);
    headers.push(
      await page.$$eval('body > header a', anchors =>
        anchors.map(anchor => `${anchor.textContent.trim()} ${anchor.href}`),
      ),
    );
  }
  expect(headers[0].length).toBeGreaterThan(0);
  expect(headers[1]).toEqual(headers[0]);
  expect(headers[2]).toEqual(headers[0]);
});

test.describe('without JavaScript', () => {
  test.use({javaScriptEnabled: false});

  for (const path of PAGES) {
    test(`${path} still shows its content`, async ({page}) => {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('#sections a').first()).toBeVisible();
      await expect(page.locator('.controls:visible')).toHaveCount(0);
      // The project lanes are progressive disclosure. Native details still
      // work without JavaScript, so open them before checking their contents.
      for (const drawer of await page.locator('details.drawer').all()) {
        if ((await drawer.getAttribute('open')) === null) await drawer.locator('summary').click();
      }
      // Nothing may ask for a press that cannot happen, and the screens are listed.
      await expect(page.locator('#menu')).toBeHidden();
      await expect(page.locator('.say[role="status"]:visible')).toHaveCount(0);
      for (const list of await page.locator('.shots').all()) await expect(list).toBeVisible();
      for (const picture of await page.locator('.view img').all()) {
        await picture.scrollIntoViewIfNeeded();
        await expect.poll(() => picture.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
      }
    });
  }
});

for (const [from, to] of [
  ['/#billing', '/work/#billing'],
  ['/#routing', '/work/#routing'],
  ['/#skills', '/work/#skills'],
  ['/#town', '/#build'],
  ['/#rhythm', '/#build'],
  ['/#observatory', '/#build'],
  ['/#slits', '/#build'],
  ['/#greenhouse', '/#bench'],
  ['/#experience', '/work/'],
  ['/#projects', '/#code'],
  ['/#compass', '/#compass'],
]) {
  test(`the old address ${from} leads to ${to}`, async ({page}) => {
    await page.goto(from);
    await expect(page).toHaveURL(to);
  });
}

test('the parcel toy keeps a parcel while billing is down and bills it once', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/work/');
  const toy = page.locator('.exhibit', {has: page.locator('[data-toy="conveyor"]')});
  await toy.scrollIntoViewIfNeeded();
  await toy.locator('[data-act="break"]').click();
  await toy.locator('[data-act="twice"]').click();
  await expect(toy).toContainText('Waiting: 1.');
  await toy.locator('[data-act="break"]').click();
  await expect(toy).toContainText('Billed: 1. Waiting: 0. Repeats ignored: 1.');
});

test('every old home page id that moved still exists on the work page', () => {
  const script = readFileSync(new URL('../js/forward.js', import.meta.url), 'utf8');
  const work = readFileSync(new URL('../work/index.html', import.meta.url), 'utf8');
  const moved = [...script.match(/const moved = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(
    match => match[1],
  );
  expect(moved.length).toBeGreaterThan(10);
  for (const id of moved) expect(work, id).toContain(`id="${id}"`);
});

// A fingerprint of what a drawing is showing.
const picture = canvas => canvas.evaluate(element => element.toDataURL());

test('pausing freezes the picture, both buttons agree and the choice follows to the other page', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#workshop > summary').click();
  const canvas = page.locator('#loop canvas');
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const toggles = page.locator('button.motion-toggle');
  await expect(toggles).toHaveCount(2);
  await toggles.last().click();
  const frozen = await picture(canvas);
  await page.waitForTimeout(600);
  expect(await picture(canvas)).toBe(frozen);
  for (const toggle of await toggles.all()) await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(toggles.first()).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/work/');
  await expect(page.locator('button.motion-toggle').first()).toHaveAttribute('aria-pressed', 'true');
});

test('reduced motion starts paused and the drawings still answer', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');
  await expect(page.locator('button.motion-toggle').first()).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#bench > summary').click();
  const exhibit = page.locator('#circuit');
  await exhibit.scrollIntoViewIfNeeded();
  await exhibit.locator('[data-act="ph"]').click();
  await expect(exhibit.locator('[data-act="ph"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(exhibit.locator('.say')).toHaveText('The pH signal reaches the screen.');
});

test('the opening makes the breadth and technical scope legible', async ({page}) => {
  await page.goto('/');
  const hero = page.locator('.hero-words');
  await expect(hero.locator('h1')).toContainText(/software behind.*online orders and returns/i);
  await expect(hero).toContainText(/Atlas.*AI prototype/i);
  await expect(hero).toContainText(/Senior Software Engineer.*Acting technical lead/s);
  await expect(hero).toContainText(/8\+ years|eight years/i);
  await expect(hero).toContainText(/enterprise applications.*global e-commerce.*distributed systems/s);
  await expect(hero).toContainText(/Java.*Spring Boot.*TypeScript.*AWS/s);
  await expect(page.locator('#day-rebound + .strengths > li > a:visible')).toHaveCount(4);
  await expect(page.locator('#day-ti + .strengths > li > a:visible')).toHaveCount(5);
  await expect(page.locator('.strengths > li > a:visible')).toHaveCount(9);
  await expect(page.locator('#day-rebound')).toContainText(/ReBound.*reverse logistics/is);
  await expect(page.locator('#day-ti')).toContainText(/B2B.*B2C.*e-commerce/s);
  await expect(page.locator('#work')).toContainText(/First Mile|reverse logistics/i);
  await expect(page.locator('#day-ti + .strengths')).toContainText(
    /tax.*currency conversion.*payment providers Adyen and PayPal/s,
  );
  await expect(page.locator('#day-ti + .strengths')).toContainText(
    /fortnightly releases to daily deployments/i,
  );
});

test('the About section positions the engineering breadth and timeline', async ({page}) => {
  await page.goto('/#road');
  const about = page.locator('#road');
  await expect(about).toContainText(/Senior Software Engineer based in the Netherlands/i);
  await expect(about).toContainText(
    /enterprise applications and a global e-commerce platform.*distributed systems supporting millions of returns/s,
  );
  await expect(about).toContainText(/business behind the software.*what to build.*reliable in production/s);
  await expect(about).toContainText(
    /acting technical lead.*architecture.*product development and technical leadership/s,
  );
  await expect(about).toContainText(
    /AI.*coding agents.*knowledge retrieval.*automated verification.*agent reliability/s,
  );
  await expect(about).toContainText(/physics.*Sanskrit texts.*Brahmāṇḍa/s);
  await expect(about).toContainText(/SAP Commerce|Hybris/i);
  const milestones = about.locator('.milestones');
  await expect(milestones).toHaveAttribute('open', '');
  await expect(about.locator('.journey li:visible')).toHaveCount(7);
  await expect(about.locator('.journey time')).toHaveText([
    '2012',
    '2015',
    '2018',
    '2020',
    '2022',
    '2025',
    '2026',
  ]);
  await milestones.locator('summary').click();
  await expect(milestones).not.toHaveAttribute('open');
  await milestones.locator('summary').click();
  await expect(milestones).toHaveAttribute('open', '');
});

test('the parcel toy ships while billing is down, and repeats are ignored', async ({page}) => {
  await page.goto('/work/');
  const toy = page.locator('.exhibit', {has: page.locator('[data-toy="conveyor"]')});
  await toy.scrollIntoViewIfNeeded();
  await toy.locator('[data-act="break"]').click();
  await expect(toy.locator('.say')).toHaveText('Billing is down. Parcels still ship; their bills wait.');
  await expect(toy.locator('[data-act="break"]')).not.toHaveAttribute('aria-pressed');
  await toy.locator('[data-act="send"]').click();
  await expect(toy).toContainText('Shipped: 1. Billed: 0. Waiting: 1.');
  // Pausing mid-flight must not leave a number behind.
  await toy.locator('[data-act="twice"]').click();
  await page
    .locator('button.motion-toggle')
    .last()
    .evaluate(button => button.click());
  await toy.locator('[data-act="break"]').click();
  await expect(toy).toContainText('Shipped: 2. Billed: 2. Waiting: 0. Repeats ignored: 1.');
});

test('the phone menu opens, closes with Escape and returns focus', async ({page}) => {
  await page.setViewportSize({width: 390, height: 800});
  await page.goto('/');
  const menu = page.locator('#menu');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#sections a').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
});

test('the screen viewer opens from the button and from the picture', async ({page}) => {
  await page.goto('/');
  await page.locator('#helpdesk > summary').click();
  const exhibit = page.locator('#phone-lessons');
  const button = exhibit.locator('button.gallery-open');
  await button.click();
  await expect(page.locator('#gallery')).toBeVisible();
  await expect(page.locator('#screen-list button')).toHaveCount(10);
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await exhibit.locator('.view').click();
  await expect(page.locator('#count')).toHaveText('1 / 10');
});

const scrollToId = (page, id) =>
  page.evaluate(target => document.getElementById(target).scrollIntoView({behavior: 'instant'}), id);

test('the header marks the section being read on both pages, one at a time', async ({page}) => {
  const current = page.locator('header nav a[aria-current]');
  await page.goto('/');
  for (const [id, name] of [
    ['work', 'Selected work'],
    ['road', 'About me'],
    ['build', 'What I build'],
  ]) {
    await scrollToId(page, id);
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(name);
  }
  await page.goto('/work/');
  // The shared header now leads back to the highlights, not to the full page.
  await expect(page.locator('#sections a[href="../#work"]')).toHaveText('Selected work');
  await expect(current).toHaveCount(0);
  await scrollToId(page, 'skills');
  await expect(current).toHaveCount(0);
});

test('the work index moors the launch at the story being read', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.goto('/work/');
  const current = page.locator('.index a[aria-current="location"]');
  for (const id of ['routing', 'storefront']) {
    await scrollToId(page, id);
    await expect(current).toHaveCount(1);
    await expect(current).toHaveAttribute('href', `#${id}`);
    const dock = await current.evaluate(link => link.closest('.index').style.getPropertyValue('--dock'));
    expect(parseInt(dock, 10)).toBeGreaterThan(0);
  }
});

test('the phone line names the squad and the story', async ({page}) => {
  await page.setViewportSize({width: 390, height: 800});
  await page.goto('/work/');
  await scrollToId(page, 'routing');
  await expect(page.locator('.index-line summary')).toHaveText('ReBound: Configurable carrier rules');
});

test('the hero turns to night by the Almere clock', async ({page}) => {
  for (const [time, night] of [
    ['2026-12-25T23:00:00+01:00', true],
    ['2026-12-25T14:37:00+01:00', false],
  ]) {
    await page.clock.setFixedTime(new Date(time));
    await page.goto('/');
    await expect(page.locator('.hero')).toHaveClass(night ? /night/ : /^(?!.*night)/);
    // At night the canvas carries the whole painting; by day only what moves.
    // How much of the sky the canvas covers.
    const covered = () =>
      page.locator('.hero-art canvas').evaluate(canvas => {
        const {data} = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height / 2);
        return data.filter((value, i) => i % 4 === 3 && value === 255).length / (data.length / 4);
      });
    if (night) await expect.poll(covered).toBeGreaterThan(0.99);
    else expect(await covered()).toBeLessThan(0.1);
  }
});

test.describe('a phone without JavaScript', () => {
  test.use({javaScriptEnabled: false, viewport: {width: 390, height: 800}});

  for (const path of PAGES) {
    test(`${path} lists the navigation`, async ({page}) => {
      await page.goto(path);
      await expect(page.locator('#menu')).toBeHidden();
      for (const link of await page.locator('#sections a').all()) await expect(link).toBeVisible();
    });
  }
});

test('the menu folds below 1000px, and closes when the window widens', async ({page}) => {
  const menu = page.locator('#menu');
  const links = page.locator('#sections a').first();
  await page.setViewportSize({width: 1000, height: 800});
  await page.goto('/');
  await expect(menu).toBeHidden();
  await expect(links).toBeVisible();
  await page.setViewportSize({width: 999, height: 800});
  await expect(links).toBeHidden();
  await menu.click();
  await expect(links).toBeVisible();
  await page.setViewportSize({width: 1280, height: 800});
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({width: 390, height: 800});
  await expect(links).toBeHidden();
});

for (const [exhibit, off, on, said, saidOff] of [
  ['#garden', 'Lights off', 'Lights on', 'Grow light on.', 'Grow light off.'],
  ['#home-lab', 'Lamp off', 'Lamp on', 'Late evening, lamp on.', 'Late evening, lamp off.'],
]) {
  test(`${exhibit} switches its light off and on`, async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/');
    await page.locator(exhibit === '#garden' ? '#bench > summary' : '#workshop > summary').click();
    const view = page.locator(`${exhibit} canvas`);
    await view.scrollIntoViewIfNeeded();
    const button = page.locator(`${exhibit} [data-act="light"]`);
    const say = page.locator(`${exhibit} .say`);
    await expect(button).toHaveText(off);
    await expect(say).toHaveText(said);
    await page.waitForTimeout(500);
    const lit = await picture(view);
    await button.click();
    await expect(button).toHaveText(on);
    await expect(say).toHaveText(saidOff);
    await expect.poll(() => picture(view)).not.toBe(lit);
    await button.click();
    await expect(say).toHaveText(said);
    await expect.poll(() => picture(view)).toBe(lit);
  });
}

for (const path of ['/', '/work/', '/work/#routing']) {
  test(`${path} does not shift as it loads on a phone`, async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shift += entry.value;
      }).observe({type: 'layout-shift', buffered: true});
    });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.shift)).toBeLessThan(0.05);
  });
}

for (const path of PAGES) {
  test(`${path} names only picture files that exist`, async ({page, request}) => {
    await page.goto(path);
    const files = await page.$$eval('img, source', elements =>
      elements.flatMap(element => {
        const listed = (element.getAttribute('srcset') ?? '')
          .split(',')
          .map(part => part.trim().split(' ')[0]);
        return [element.getAttribute('src'), ...listed]
          .filter(Boolean)
          .map(name => new URL(name, document.baseURI).href);
      }),
    );
    for (const file of new Set(files)) expect((await request.get(file)).status(), file).toBe(200);
  });
}

test('a broken address gets an answer and the server carries on', async ({request}) => {
  expect((await request.get('/%')).status()).toBe(400);
  expect((await request.get('/')).status()).toBe(200);
});

test('the pin names Almere and its local time, and pauses with the rest', async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-25T14:47:00+01:00'));
  await page.goto('/');
  await expect(page.locator('.pin')).toHaveText(/^\s*Almere, Netherlands\s*, local time 14:47\s*$/);
  const pin = page.locator('.pin svg');
  const animated = () => pin.evaluate(element => element.getAnimations().length);
  await expect.poll(animated).toBeGreaterThan(0);
  await page.locator('button.motion-toggle').first().click();
  await expect.poll(animated).toBe(0);
});

test('printing includes every project and restores the chosen disclosures', async ({page}) => {
  await page.goto('/#bench');
  const panels = page.locator('main details[open]');
  await expect(panels).toHaveCount(2);
  await expect(page.locator('.milestones')).toHaveAttribute('open', '');
  await page.emulateMedia({media: 'print'});
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(panels).toHaveCount(5);
  for (const entry of [
    '#garden .about',
    '#home-lab .about',
    '#phone-lessons .about',
    '#code .ledger',
    '.journey',
  ]) {
    await expect(page.locator(entry)).toBeVisible();
  }
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({media: 'screen'});
  await expect(panels).toHaveCount(2);
  await expect(page.locator('.milestones')).toHaveAttribute('open', '');
  await expect(page.locator('#bench')).toHaveAttribute('open', '');
});
