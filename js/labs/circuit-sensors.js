// The four probes on the bench.
import {ROWS, COLORS} from './circuit-layout.js';
import {INK, LAMP, CORAL, BRASS, IVORY, RED, SLATE, STEEL} from './pixels.js';

// A two-core lead: the signal and its ground, twisted together.
function lead({cable}, points, [color, light]) {
  cable(
    points.map(([x, y]) => [x, y + 2]),
    SLATE.fill,
    SLATE.light,
    1,
  );
  cable(points, color, light, 1);
}

// pH: a glass bulb in a guard, then a coaxial lead to a gold BNC collar.
export function paintPh(g) {
  const {rect, block, disc, shadow, cable} = g;
  const y = ROWS.ph;
  cable(
    [
      [44, y],
      [49, y - 6],
      [55, y - 7],
      [58, y - 2],
      [61, y],
    ],
    SLATE.fill,
    SLATE.light,
    2,
  );
  shadow(13, y - 5, 32, 11, 4);
  block(14, y - 6, 24, 13, IVORY);
  disc(11, y, 6, INK);
  disc(11, y, 5, '#57b6d4');
  disc(10, y - 1, 3, '#a8ecf4');
  rect(8, y - 3, 2, 2, '#ffffff');
  for (const dy of [-6, 0, 6]) rect(5, y + dy - (dy > 0 ? 1 : 0), 9, 1, SLATE.deep);
  rect(5, y - 6, 1, 13, SLATE.deep);
  block(20, y - 7, 6, 15, {
    deep: '#3a1458',
    shade: '#6a2c8c',
    fill: '#9a48c0',
    light: '#e09cff',
    glint: '#fff',
  });
  block(36, y - 5, 9, 11, SLATE);
  rect(28, y - 3, 6, 1, IVORY.shade);
  rect(28, y, 4, 1, IVORY.shade);
}

// Temperature: a stainless probe, heat-shrink collar and a thin lead.
export function paintTemperature(g) {
  const {rect, block, brushed, shadow} = g;
  const y = ROWS.temperature;
  lead(
    g,
    [
      [46, y - 1],
      [52, y - 3],
      [58, y - 1],
      [63, y - 1],
    ],
    COLORS.temperature,
  );
  shadow(7, y - 4, 42, 8, 4);
  rect(7, y - 4, 31, 9, INK);
  rect(6, y - 3, 1, 7, INK);
  brushed(7, y - 3, 30, 7, STEEL, 21);
  rect(8, y - 3, 29, 1, STEEL.glint);
  rect(7, y + 3, 30, 1, STEEL.deep);
  rect(12, y - 3, 1, 7, STEEL.shade);
  block(36, y - 6, 13, 13, SLATE, {depth: 2});
  for (const x of [39, 42]) rect(x, y - 4, 1, 9, CORAL);
}

// Conductivity: a round body with a hollow cup at the tip and two short
// electrodes recessed inside it.
export function paintNutrients(g) {
  const {rect, block, shadow} = g;
  const y = ROWS.nutrients;
  lead(
    g,
    [
      [46, y - 1],
      [52, y + 2],
      [57, y - 1],
      [63, y - 1],
    ],
    COLORS.nutrients,
  );
  shadow(10, y - 8, 36, 17, 5);
  // The cup, seen a little from its open end: a round rim, a dark bore and the
  // two electrode tips well inside it.
  rect(11, y - 9, 15, 19, INK);
  rect(11, y - 8, 14, 17, SLATE.fill);
  rect(11, y - 7, 14, 2, SLATE.glint);
  rect(11, y + 5, 14, 3, SLATE.shade);
  const oval = (rx, ry, color) => {
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
      rect(11 - half, y + dy, half * 2 + 1, 1, color);
    }
  };
  oval(6, 9, INK);
  oval(5, 8, SLATE.light);
  oval(3, 6, '#05030f');
  for (const dy of [-3, 2]) {
    rect(10, y + dy, 3, 2, BRASS.light);
    rect(10, y + dy, 2, 1, BRASS.glint);
  }
  block(23, y - 7, 20, 15, SLATE);
  rect(27, y - 6, 3, 13, BRASS.fill);
  rect(27, y - 6, 1, 13, BRASS.glint);
  rect(32, y - 6, 1, 13, BRASS.shade);
  block(42, y - 4, 7, 9, STEEL);
}

// Water level: a small board with interleaved copper fingers.
export function paintWater(g) {
  const {rect, block, shadow} = g;
  const y = ROWS.water;
  lead(
    g,
    [
      [52, y - 1],
      [58, y - 1],
      [63, y - 1],
    ],
    COLORS.water,
  );
  shadow(7, y - 9, 46, 18, 4);
  block(6, y - 10, 46, 19, RED, {depth: 2});
  for (let i = 0; i < 4; i++) {
    const top = y - 7 + i * 4;
    rect(i % 2 ? 11 : 9, top, 24, 2, i % 2 ? BRASS.light : BRASS.glint);
  }
  for (const [x, top] of [
    [9, y - 7],
    [34, y - 3],
  ])
    rect(x, top, 1, 10, BRASS.light);
  block(37, y - 5, 8, 9, SLATE);
  rect(47, y - 7, 2, 2, LAMP);
  block(47, y - 1, 7, 9, IVORY);
}
