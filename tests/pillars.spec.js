import {expect, test} from '@playwright/test';

const storyIds = [
  'coordination',
  'product',
  'leadership',
  'expert',
  'integrations',
  'enterprise-integrations',
  'commerce',
  'storefront',
  'performance',
  'store-operations',
  'releases',
  'labels',
  'routing',
  'escalation',
  'infrastructure',
  'on-call',
  'billing',
  'reconciliation',
  'atlas',
  'application',
  'migration',
  'business-tools',
  'support',
  'hackathons',
  'intern',
];

const pillarIds = [
  'technical-leadership',
  'commercial',
  'carrier-integrations-and-reliability',
  'architecture',
  'agentic',
  'earlier-work-at-texas-instruments',
];

test('the archive opens with six pillars and keeps every story addressable', async ({page}) => {
  await page.goto('/work/');

  await expect(page.locator('section.pillar')).toHaveCount(6);
  expect(
    await page.locator('section.pillar').evaluateAll(sections => sections.map(section => section.id)),
  ).toEqual(pillarIds);
  for (const id of pillarIds) {
    await expect(page.locator(`section.pillar#${id} > h2`)).toBeVisible();
  }

  const stories = page.locator('article.story');
  await expect(stories).toHaveCount(storyIds.length);
  expect(await stories.evaluateAll(items => items.map(item => item.id))).toEqual(storyIds);
  await expect(page.locator('article.experiment#agent-lab')).toHaveCount(1);
  await expect(page.locator('article.toy#try-it')).toHaveCount(1);

  for (const [pillar, firstStory] of [
    ['technical-leadership', 'coordination'],
    ['commercial', 'integrations'],
    ['carrier-integrations-and-reliability', 'labels'],
    ['architecture', 'billing'],
    ['agentic', 'atlas'],
    ['earlier-work-at-texas-instruments', 'application'],
  ]) {
    await expect(page.locator(`section.pillar#${pillar} article`).first()).toHaveAttribute('id', firstStory);
  }
});

test('desktop and phone indexes share the pillar and story order', async ({page}) => {
  await page.goto('/work/');
  const order = await page
    .locator('.chapters')
    .evaluate(root => [...root.querySelectorAll('section, article, .position')].map(el => '#' + el.id));
  for (const selector of ['.index', '.index-line']) {
    const hashes = await page
      .locator(`${selector} a[href^="#"]`)
      .evaluateAll(links => links.map(link => link.getAttribute('href')));
    expect(hashes).toEqual(order);
    expect(hashes).toEqual(expect.arrayContaining([...pillarIds.map(id => `#${id}`), '#try-it']));
    expect(hashes.filter(hash => storyIds.includes(hash.slice(1)))).toEqual(storyIds.map(id => `#${id}`));
    expect(hashes).toEqual(expect.arrayContaining(['#agent-lab', '#try-it', '#career']));
  }
});

test('the archive carries production evidence instead of repeating isolated claims', async ({page}) => {
  await page.goto('/work/');
  for (const [story, links] of [
    ['billing', ['reconciliation', 'try-it', 'on-call']],
    ['coordination', ['on-call', 'leadership', 'product']],
  ]) {
    for (const id of links) await expect(page.locator(`#${story} a[href="#${id}"]`)).toBeVisible();
  }
  await expect(page.locator('#coordination')).toContainText('commercial requests');
  await expect(page.locator('#coordination')).toContainText('acceptance criteria');
  await expect(page.locator('#billing')).toContainText('build-or-buy review');
  await expect(page.locator('#billing')).toContainText('under one week');
  await expect(page.locator('#reconciliation')).toContainText('EventBridge');
  await expect(page.locator('#reconciliation')).toContainText('DynamoDB');
  await expect(page.locator('#reconciliation a[href="#try-it"]')).toBeVisible();
  await expect(page.locator('#try-it a[href="#reconciliation"]')).toBeVisible();
  await expect(page.locator('#labels')).toContainText('50+ carriers');
  await expect(page.locator('#labels')).toContainText('contract tests');
  await expect(page.locator('#atlas .lead')).toContainText('existing permissions');
  for (const id of ['reconciliation', 'atlas', 'on-call', 'commerce']) {
    await expect(page.locator(`#skills a[href="#${id}"]`)).toBeVisible();
  }
});

test('phone index labels stay concise and lead to a visible pillar', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await page.goto('/work/');
  const labels = await page
    .locator('.index-line a')
    .evaluateAll(links =>
      links.map(link => ({text: link.textContent.trim(), hash: link.getAttribute('href')})),
    );
  expect(labels.length).toBeGreaterThan(storyIds.length);
  expect(Math.max(...labels.map(({text}) => text.length))).toBeLessThanOrEqual(36);
  for (const id of pillarIds) {
    await page.locator('.index-line summary').click();
    const link = page.locator(`.index-line a[href="#${id}"]`);
    await link.click();
    await expect(page).toHaveURL(`/work/#${id}`);
    await expect(page.locator(`section.pillar#${id} > h2`)).toBeInViewport();
    await page.goto('/work/');
  }
});

test('direct links open early-work disclosures and keyboard toggling remains available', async ({page}) => {
  await page.goto('/work/#intern');
  const intern = page.locator('#intern details');
  const summary = intern.locator('summary');
  await expect(intern).toHaveAttribute('open', '');
  await summary.press('Space');
  await expect(intern).not.toHaveAttribute('open');
  await summary.press('Enter');
  await expect(intern).toHaveAttribute('open', '');

  await page.goto('/#application');
  await expect(page).toHaveURL('/work/#application');
  await expect(page.locator('#application details')).toHaveAttribute('open', '');
});

test.describe('early-work disclosures without JavaScript', () => {
  test.use({javaScriptEnabled: false});

  test('native details can reveal the condensed Texas Instruments stories', async ({page}) => {
    await page.goto('/work/#intern');
    const intern = page.locator('#intern details');
    await expect(intern).not.toHaveAttribute('open');
    await intern.locator('summary').press('Enter');
    await expect(intern).toHaveAttribute('open', '');
    await expect(intern.locator('p')).toBeVisible();
  });
});

test('using the phone index twice reopens the linked disclosure and focuses its summary', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/work/');
  const line = page.locator('.index-line summary');
  const story = page.locator('#support details');
  for (let visit = 0; visit < 2; visit++) {
    await line.click();
    await page.locator('.index-line a[href="#support"]').click();
    await expect(story).toHaveAttribute('open', '');
    await expect(story.locator('summary')).toBeFocused();
    await expect(story.locator('summary')).toBeInViewport({ratio: 1});
    await page.keyboard.press('Enter');
    await expect(story).not.toHaveAttribute('open');
  }
});

test('printing shows all the evidence and restores just the previously open story', async ({page}) => {
  await page.goto('/work/#migration');
  const opened = page.locator('.chapters details[open]');
  await expect(opened).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(opened).toHaveCount(storyIds.length + 2);
  await expect(page.locator('.index-line')).not.toHaveAttribute('open');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(opened).toHaveCount(1);
  await expect(page.locator('#migration details')).toHaveAttribute('open', '');
});
