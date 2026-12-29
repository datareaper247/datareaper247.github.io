import {expect, test} from '@playwright/test';

const publicPages = ['/', '/work/'];

test.describe('public portfolio', () => {
  for (const path of publicPages) {
    test(`${path} does not expose a CV or resume download`, async ({page, request}) => {
      await page.goto(path);

      await expect(page.getByRole('link', {name: /\b(cv|resume)\b/i})).toHaveCount(0);
      const links = await page
        .locator('a[href]')
        .evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href') ?? ''));
      expect(links.some(href => /(?:cv|resume|\.pdf)(?:$|[?#])/i.test(href))).toBe(false);

      const response = await request.get(new URL('/Ashwin-Purohit-CV.pdf', page.url()).toString());
      expect(response.status()).toBe(404);
    });
  }

  test('the homepage keeps the breadth, ownership and AI positioning', async ({page}) => {
    await page.goto('/');
    const main = page.locator('main');
    await expect(main).toContainText('I build the software behind');
    await expect(main).toContainText('online orders and returns');
    await expect(main).toContainText(
      /enterprise applications.*global e-commerce.*distributed systems supporting millions of returns/s,
    );
    await expect(main).toContainText('First Mile roadmap');
    await expect(main).toContainText('architecture reviews');
    await expect(main).toContainText('on-call shifts');
    await expect(main).toContainText('Atlas');
    await expect(page.locator('.atlas-story')).toContainText('Model Context Protocol (MCP) prototype');
    await expect(page.locator('#compass')).toContainText('helping engineers grow');
    await expect(page.locator('#work')).toContainText('4+ weeks to under one week');
  });

  test('the experience page presents the 25th story and its enterprise-integration proof', async ({page}) => {
    await page.goto('/work/');
    await expect(page.locator('h1')).toContainText('View all experience');
    await expect(page.locator('main')).toContainText('Engineering decisions behind checkout and returns');
    await expect(page.locator('article.story')).toHaveCount(25);
    await expect(page.locator('article.experiment#agent-lab')).toHaveCount(1);
    await expect(page.locator('#enterprise-integrations')).toHaveCount(1);
    await expect(page.locator('#enterprise-integrations')).toContainText('SAP Commerce');
    const summaries = page.locator('article.compact details');
    await expect(summaries).toHaveCount(26);
    for (const story of await summaries.all()) {
      await expect(story.locator('summary h4')).toHaveCount(1);
      await expect(story.locator(':scope > p').first()).toHaveText(/\S/);
    }
  });
});
