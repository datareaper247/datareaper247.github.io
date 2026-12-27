import {expect, test} from '@playwright/test';

async function openDrawer(page, id) {
  const drawer = page.locator(`details#${id}`);
  if (!(await drawer.count())) return;
  if ((await drawer.getAttribute('open')) === null) await drawer.locator('summary').click();
}

test('gallery overview uses thumbnail files until a screen is chosen', async ({page, request}) => {
  const full = [];
  page.on('request', req => {
    if (req.url().includes('/screens/brahmanda-')) full.push(req.url());
  });
  await page.goto('/');
  const button = page.locator('#brahmanda button.gallery-open');
  await button.click();
  const tiles = page.locator('#screen-list button');
  await expect(tiles.first()).toBeFocused();
  await expect(tiles).toHaveCount(12);
  await expect(page.locator('#current')).not.toHaveAttribute('src');
  expect(full).toHaveLength(0);
  await tiles.nth(2).press('Enter');
  await expect(page.locator('#count')).toHaveText('3 / 12');
  await expect(page.locator('#current')).toBeVisible();
  expect(full).toHaveLength(1);
  expect(full[0]).toMatch(/brahmanda-rings\.webp$/);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#count')).toHaveText('4 / 12');
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();

  for (const id of ['brahmanda', 'phone-lessons', 'scam-advisor']) {
    if (id !== 'brahmanda') await openDrawer(page, 'helpdesk');
    const opener = page.locator(`#${id} button.gallery-open`);
    await opener.click();
    const images = page.locator('#screen-list img');
    const originals = await page
      .locator(`#${id} .shots a`)
      .evaluateAll(links => links.map(link => link.href));
    await expect(images).toHaveCount(originals.length);
    const thumbs = await images.evaluateAll(nodes => nodes.map(node => node.src));
    expect(thumbs).toEqual(originals.map(url => url.replace('/screens/', '/screens/thumb/')));
    for (const url of thumbs) expect((await request.get(url)).ok(), url).toBe(true);
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
  }
});

test('each picture opens the matching screen and returns focus to its gallery button', async ({page}) => {
  await page.goto('/');
  for (const [id, positions] of [
    ['brahmanda', ['3 / 12']],
    ['phone-lessons', ['1 / 10', '5 / 10']],
    ['scam-advisor', ['2 / 5', '4 / 5']],
  ]) {
    if (id !== 'brahmanda') await openDrawer(page, 'helpdesk');
    const exhibit = page.locator(`#${id}`);
    const pictures = exhibit.locator('.view-open');
    await expect(pictures).toHaveCount(positions.length);
    for (const [i, position] of positions.entries()) {
      const picture = pictures.nth(i);
      const target = await picture.evaluate(link => link.href);
      await picture.click();
      await expect(page.locator('#count')).toHaveText(position);
      await expect(page.locator('#current')).toBeVisible();
      await expect(page.locator('#current')).toHaveJSProperty('src', target);
      await page.keyboard.press('Escape');
      await expect(exhibit.locator('button.gallery-open')).toBeFocused();
    }
  }
});

test('chapter ranges have the same high contrast as the selected label', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 900});
  await page.goto('/');
  await openDrawer(page, 'helpdesk');
  for (const id of ['phone-lessons', 'scam-advisor']) {
    const opener = page.locator(`#${id} button.gallery-open`);
    await opener.click();
    await page.locator('#gallery .overview').click();
    const chapters = page.locator('#gallery .chapters button');
    await expect(chapters.first()).toBeVisible();
    for (const chapter of await chapters.all()) {
      await chapter.click();
      await expect(chapter).toHaveAttribute('aria-current', 'step');
      await expect(chapter.locator('small')).toHaveCSS('color', 'rgb(246, 243, 234)');
      await expect(chapter.locator('img')).toHaveAttribute('src', /\/screens\/thumb\//);
    }
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
  }
});

test('the two About me questions open the right atlas screens and keep keyboard focus', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/#road');
  await expect(page.locator('#road .milestones')).not.toHaveAttribute('open');
  await expect(page.locator('#compass')).toContainText('quantum physics');
  for (const [name, file, position] of [
    ['Mars', 'mars', '6 / 12'],
    ['imagination', 'bare', '12 / 12'],
  ]) {
    const question = page.locator('#road').getByRole('link', {name: new RegExp(name)});
    await expect(question).toHaveAttribute('aria-haspopup', 'dialog');
    await question.press('Enter');
    await expect(page.locator('#count')).toHaveText(position);
    await expect(page.locator('#current')).toHaveAttribute('src', new RegExp(`brahmanda-${file}\\.webp$`));
    await page.keyboard.press('Escape');
    await expect(question).toBeFocused();
    await expect(page).toHaveURL('/#road');
  }
});

test('all screen links remain available without dialog support', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.addInitScript(() => {
    HTMLDialogElement.prototype.showModal = undefined;
  });
  await page.goto('/');
  await openDrawer(page, 'helpdesk');
  await expect(page.locator('.gallery-open:visible')).toHaveCount(0);
  const links = page.locator('#road a[data-atlas]');
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(link).not.toHaveAttribute('aria-haspopup');
    await expect(link).toHaveAttribute('href', /^assets\/screens\/brahmanda-(mars|bare)\.webp$/);
  }
  await expect(page.locator('.shots a:visible')).toHaveCount(27);
});
