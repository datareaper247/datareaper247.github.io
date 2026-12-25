import {expect, test} from '@playwright/test';

const stripes = 'Both slits open. The dots form stripes.';
const patch = 'One slit open. The dots form one broad patch.';

// Compare the centre of the detector with the first dark fringe on either
// side. Each band is four rows of the 310 × 220 drawing, scaled to the canvas.
async function detector(exhibit) {
  return exhibit.locator('canvas').evaluate(canvas => {
    const zoom = canvas.width / 310;
    const screen = canvas.getContext('2d');
    const hits = offset => {
      const row = 102 + offset - 2;
      const {data} = screen.getImageData(223 * zoom, row * zoom, 42 * zoom, 4 * zoom);
      let dots = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 200) dots++;
      return dots / (zoom * zoom);
    };
    return {centre: hits(0), sides: (hits(-11) + hits(11)) / 2};
  });
}

for (const mode of ['moving', 'reduced', 'paused']) {
  test(`slit changes show and describe the new pattern immediately (${mode})`, async ({page}) => {
    await page.emulateMedia({reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference'});
    await page.addInitScript(() => {
      let seed = 1;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    await page.goto('/');
    if (mode === 'paused') await page.locator('.motion-toggle').first().click();
    const exhibit = page.locator('#slits');
    await exhibit.scrollIntoViewIfNeeded();
    const status = exhibit.getByRole('status');
    await expect(status).toHaveText(stripes);
    const both = await detector(exhibit);
    expect(both.centre).toBeGreaterThan(20);
    expect(both.sides).toBeLessThan(both.centre / 3);

    await exhibit.getByRole('button', {name: 'Close one slit'}).click();
    await expect(status).toHaveText(patch);
    await expect(status).toHaveAttribute('aria-live', 'polite');
    const single = await detector(exhibit);
    expect(single.sides).toBeGreaterThan(single.centre / 2);

    await exhibit.getByRole('button', {name: 'Start again'}).click();
    if (mode === 'moving') {
      await expect(status).toHaveText('One slit open. One dot at a time.');
    } else {
      await expect(status).toHaveText(patch);
      expect((await detector(exhibit)).centre).toBeGreaterThan(20);
    }
    await exhibit.getByRole('button', {name: 'Open both slits'}).click();
    await expect(status).toHaveText(stripes);
  });
}
