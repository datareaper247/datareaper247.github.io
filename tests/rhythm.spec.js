import {test, expect} from '@playwright/test';

const picture = page => page.locator('#rhythm canvas').evaluate(canvas => canvas.toDataURL());

for (const mode of ['moving', 'reduced', 'paused']) {
  test('petals, keys, audio and reset agree when ' + mode, async ({page}) => {
    await page.emulateMedia({reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference'});
    await page.addInitScript(() => {
      window.onsets = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (at, ...args) {
        window.onsets.push(at);
        return start.call(this, at, ...args);
      };
    });
    await page.goto('/#slits');
    await expect(page).toHaveURL('/#rhythm');
    const instrument = page.locator('#rhythm');
    if (mode === 'paused') await page.locator('.motion-toggle').first().click();
    await instrument.scrollIntoViewIfNeeded();
    const keys = instrument.locator('[data-beat]');
    const play = instrument.locator('[data-act=play]');
    const reset = instrument.locator('[data-act=reset]');
    const say = instrument.getByRole('status');
    await expect(keys).toHaveCount(8);
    await expect(say).toHaveText('12 units');
    await expect(reset).toBeDisabled();
    const still = await picture(page);
    await keys.first().press('Space');
    await expect(say).toContainText('13 units');
    await expect(keys.first()).toHaveAccessibleName(/long/);
    const changed = await picture(page);
    expect(changed).not.toEqual(still);
    const box = await instrument.locator('canvas').boundingBox();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.23);
    expect(await picture(page)).toBe(still);
    await keys.nth(1).press('Enter');
    await expect(say).toContainText('11 units');
    await reset.click();
    await expect(reset).toBeDisabled();
    expect(await picture(page)).toEqual(still);
    expect(await page.evaluate(() => window.onsets.length)).toBe(0);
    await play.click();
    await expect(play).toHaveText('Stop');
    await expect(say).toContainText('Playing');
    const times = await page.evaluate(() =>
      window.onsets.map(value => Math.round((value - window.onsets[0]) * 1000)),
    );
    expect(times).toEqual([0, 235, 705, 940, 1410, 1645, 2115, 2350]);
    if (mode === 'moving') await expect.poll(() => picture(page)).not.toBe(still);
    else {
      await page.waitForTimeout(330);
      expect(await picture(page)).toBe(still);
    }
    await play.click();
    await expect(say).toContainText('Stopped');
    expect(await picture(page)).toBe(still);
  });
}
test('no audio support still allows silent editing', async ({page}) => {
  await page.addInitScript(() => {
    window.AudioContext = undefined;
    window.webkitAudioContext = undefined;
  });
  await page.goto('/#rhythm');
  await page.locator('#rhythm [data-act="play"]').click();
  await expect(page.locator('#rhythm .say')).toContainText('Audio unavailable');
  await page.locator('#rhythm [data-beat="7"]').click();
  await expect(page.locator('#rhythm .say')).toContainText('11 units');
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
    const result = page.locator('.hero-result mark');
    const lines = await result.evaluate(el => el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight));
    expect(lines).toBeCloseTo(1, 1);
    for (const name of ['Selected work', 'Try the parcel demo']) {
      await expect(page.locator('.hero-links').getByRole('link', {name})).toBeInViewport({ratio: 1});
    }
    const box = await page.locator('.pin-flag').boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(75);
  }
});
test('the byte, selected key, and source screen match the drawing', async ({page}) => {
  await page.goto('/#rhythm');
  const first = page.locator('[data-beat="0"]');
  await expect(page.locator('#rhythm code')).toHaveText('01010101');
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#rhythm code')).toHaveText('11010101');
  const source = page.locator('[data-metre]');
  await source.click();
  await expect(page.locator('#count')).toHaveText('9 / 12');
  await expect(page.locator('#current')).toHaveAttribute('src', /brahmanda-metre.webp/);
  await page.keyboard.press('Escape');
  await expect(source).toBeFocused();
  await expect(page.locator('#rhythm code')).toHaveText('11010101');
});
test('a change, a gallery or leaving the instrument stops playback', async ({page}) => {
  await page.goto('/#rhythm');
  const play = page.locator('#rhythm [data-act="play"]');
  for (const action of ['edit', 'gallery', 'leave']) {
    await play.click();
    await expect(play).toHaveText('Stop');
    if (action === 'edit') await page.locator('#rhythm [data-beat="6"]').click();
    if (action === 'gallery') {
      await page.locator('[data-metre]').click();
      await expect(page.locator('#gallery')).toBeVisible();
    }
    if (action === 'leave') await page.evaluate(() => window.scrollTo(0, 0));
    await expect(play).toHaveText('Play rhythm', {timeout: 1600});
    await page.keyboard.press('Escape');
  }
});
