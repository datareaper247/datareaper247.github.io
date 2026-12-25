import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ENVELOPE, FRINGE, HALF_HEIGHT, intensity, landing} from '../../js/labs/interference.js';

// A small seeded generator (mulberry32), so that a sampled run is repeatable.
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const close = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

test('the centre of the screen is the brightest point', () => {
  assert.equal(intensity(0, true), 1);
  assert.equal(intensity(0, false), 1);
});

test('two slits leave dark fringes halfway between bright ones', () => {
  close(intensity(FRINGE / 2, true), 0);
  close(intensity(FRINGE * 1.5, true), 0);
  assert.ok(intensity(FRINGE, true) > 0.8);
});

test('one slit has a broad patch and no fringes', () => {
  close(intensity(ENVELOPE, false), 0);
  for (let y = 1; y < ENVELOPE; y++) assert.ok(intensity(y, false) < intensity(y - 1, false));
});

test('particles land on the screen in proportion to the intensity', () => {
  for (const bothOpen of [true, false]) {
    const random = seeded(7);
    const bins = new Array(23).fill(0);
    const width = (2 * HALF_HEIGHT) / bins.length;
    const samples = 100_000;
    for (let i = 0; i < samples; i++) {
      const y = landing(bothOpen, random);
      assert.ok(Math.abs(y) <= HALF_HEIGHT);
      bins[Math.floor((y + HALF_HEIGHT) / width)]++;
    }
    // Expected share of each bin, integrating the intensity numerically.
    const areas = bins.map((_, bin) => {
      let area = 0;
      for (let k = 0; k < 200; k++)
        area += intensity(-HALF_HEIGHT + (bin + (k + 0.5) / 200) * width, bothOpen);
      return area;
    });
    const total = areas.reduce((sum, area) => sum + area);
    bins.forEach((count, bin) => close(count / samples, areas[bin] / total, 0.005));
  }
});
