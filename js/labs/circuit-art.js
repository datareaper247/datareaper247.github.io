// The still parts of the bench: its top, the tools and the dashboard screen,
// and the order everything is painted in.
import {
  paintInterfaces,
  paintJumpers,
  paintArduino,
  paintChip,
  paintPi,
  paintCables,
  paintLinks,
} from './circuit-boards.js';
import {SCREEN} from './circuit-layout.js';
import {paintPh, paintTemperature, paintNutrients, paintWater} from './circuit-sensors.js';
import {
  SHEET,
  INK,
  SHADOW,
  LAMP,
  GLOW,
  CORAL,
  BRASS,
  ENAMEL,
  IVORY,
  LEAF,
  RED,
  SLATE,
  STEEL,
  noise,
} from './pixels.js';

// Scarred planks, a lamp's warm pool and the cutting mat on top of them.
function paintBench(g) {
  const {rect, pool, planks, shadow, block, dither, knob} = g;
  planks(0, 0, SHEET.w, SHEET.h, {board: 22, seed: 11});
  shadow(8, 6, 290, 204, 6);
  block(
    7,
    5,
    291,
    204,
    {deep: '#0d0a2a', shade: '#1a1745', fill: '#232257', light: '#4b4c92', glint: '#8b8ccc'},
    {depth: 3},
  );
  for (let x = 14; x < 294; x += 16) rect(x, 9, 1, 198, '#2d2e68');
  for (let y = 17; y < 206; y += 16) rect(10, y, 285, 1, '#2d2e68');
  for (let x = 14; x < 294; x += 4) rect(x, 9, 1, x % 16 === 14 ? 4 : 2, '#6c6db0');
  // Knife cuts left by older projects.
  for (let i = 0; i < 26; i++) {
    const x = 12 + noise(i) * 270;
    const y = 12 + noise(i + 50) * 192;
    for (let k = 0; k < 3 + noise(i + 7) * 9; k++) rect(x + k, y - k / 3, 1, 1, '#3c3d7c');
  }
  pool(95, 24, 190, 175, {alpha: 0.36});
  // The mat's grain.
  for (let i = 0; i < 700; i++)
    rect(9 + noise(i + 300) * 286, 8 + noise(i + 900) * 198, 1, 1, i % 3 ? '#1a174a66' : '#7b72c044');
  dither(236, 160, 64, 52, '#0d0a2a', 5);
  knob(303, 170, 2, STEEL);
}

// A breadboard with a half-finished circuit, and the screwdriver beside it.
function paintSpares(g) {
  const {rect, block, shadow, cable, line, disc} = g;
  shadow(88, 190, 50, 17, 4);
  block(88, 190, 50, 17, IVORY, {depth: 2});
  rect(91, 198, 44, 1, IVORY.shade);
  for (let x = 92; x < 135; x += 4) for (const y of [193, 196, 201, 204]) rect(x, y, 1, 1, IVORY.deep);
  cable(
    [
      [96, 196],
      [100, 186],
      [114, 186],
      [120, 193],
    ],
    RED.light,
    RED.glint,
    1,
  );
  for (const [x, c, hi] of [
    [110, RED.light, RED.glint],
    [127, LEAF.light, LEAF.glint],
  ]) {
    disc(x, 200, 2, c);
    rect(x - 1, 198, 1, 1, hi);
  }
  rect(114, 200, 11, 1, STEEL.light);
  rect(116, 199, 7, 3, '#e0b070');
  rect(118, 199, 1, 3, RED.fill);
  rect(120, 199, 1, 3, INK);
  line(138, 181, 166, 171, SHADOW, 3);
  line(136, 178, 153, 171, INK, 7);
  line(136, 178, 152, 171, CORAL, 5);
  line(137, 176, 150, 170, LAMP, 1);
  line(153, 171, 169, 164, INK, 3);
  line(153, 171, 168, 164, STEEL.light, 1);
}

// A clear drawer unit moulded into the mat: screws, resistors, LEDs.
function paintTray(g) {
  const {rect, block, shadow, knob, glass} = g;
  shadow(172, 8, 72, 18, 4);
  block(172, 8, 72, 18, SLATE, {depth: 2});
  for (let i = 0; i < 4; i++) {
    const x = 174 + i * 17;
    rect(x, 10, 16, 13, INK);
    rect(x + 1, 11, 14, 11, SLATE.shade);
  }
  for (const [x, y] of [
    [177, 14],
    [182, 17],
    [185, 13],
  ]) {
    knob(x, y, 2, STEEL);
    rect(x - 1, y, 3, 1, INK);
  }
  for (const y of [13, 18]) {
    rect(192, y + 1, 13, 1, STEEL.light);
    rect(195, y, 7, 3, '#e0b070');
    rect(197, y, 1, 3, RED.fill);
    rect(199, y, 1, 3, INK);
  }
  for (const [x, y, c] of [
    [213, 14, CORAL],
    [219, 17, LEAF.light],
    [220, 12, LAMP],
  ]) {
    knob(x, y, 2, {...IVORY, shade: c, fill: c});
  }
  for (const [x, y] of [
    [229, 13],
    [233, 17],
    [228, 19],
  ]) {
    rect(x, y, 5, 3, INK);
    rect(x + 1, y, 3, 2, ENAMEL.light);
  }
  glass(174, 10, 67, 13, 'rgba(150,180,255,.08)');
}

// A soldering iron resting in a coiled stand, with a sponge and a reel.
function paintIron(g) {
  const {rect, block, shadow, polygon, cable, line, knob, path} = g;
  // The barrel runs from the tip (upper left) to the cable (lower right);
  // grip and bands are quadrilaterals square to that axis.
  const along = (u, side) => [Math.round(252 + 38 * u - 0.75 * side), Math.round(34 + 52 * u + 0.66 * side)];
  // Stand: a heavy base with a brass sponge tray.
  shadow(250, 92, 48, 22, 6);
  block(250, 92, 48, 22, SLATE, {depth: 4});
  block(270, 96, 24, 13, {...BRASS, fill: '#e8c04c', light: '#ffe58c', shade: '#a87a24'});
  for (let i = 0; i < 16; i++) rect(272 + noise(i) * 19, 98 + noise(i + 9) * 9, 2, 1, BRASS.shade);
  path([[258, 94], [254, 66], along(0.39, 10)], INK, 4);
  path([[258, 94], [254, 66], along(0.39, 10)], STEEL.fill, 2);
  block(254, 90, 10, 9, STEEL);
  cable(
    [
      [288, 84],
      [296, 88],
      [301, 78],
      [302, 58],
      [298, 40],
      [306, 24],
      [310, 18],
    ],
    SLATE.fill,
    SLATE.light,
    3,
  );
  // The spring that holds the iron: rings square to the barrel, the back half of
  // each painted before the barrel and the front half after it.
  const spring = front => {
    for (const [u, radius] of [
      [0.17, 8],
      [0.28, 9],
      [0.39, 10],
    ]) {
      for (let a = -1.57; a <= 1.57; a += 0.1) {
        const [x, y] = along(u + (front ? 0.07 : -0.07) * Math.cos(a), radius * Math.sin(a));
        rect(x, y + 1, 2, 1, INK);
        rect(x, y, front ? 2 : 1, 1, front ? STEEL.glint : STEEL.shade);
      }
    }
  };
  const band = (from, to, wide, color, narrow = wide) =>
    polygon([along(from, -wide), along(to, -narrow), along(to, narrow), along(from, wide)], color);
  band(0.02, 0.98, 7, 'rgba(10,4,32,.35)', 9);
  spring(false);
  line(...along(0, 0), ...along(0.14, 0), INK, 4);
  line(...along(0.02, 0), ...along(0.14, 0), STEEL.light, 2);
  band(0.13, 0.46, 4.5, INK);
  band(0.14, 0.45, 3, STEEL.fill);
  line(...along(0.14, -2), ...along(0.45, -2), STEEL.glint);
  band(0.45, 0.52, 7.5, INK);
  band(0.46, 0.51, 6, STEEL.light);
  band(0.51, 1, 7, INK, 6);
  band(0.52, 0.98, 5.5, ENAMEL.fill, 4.5);
  line(...along(0.53, -4), ...along(0.96, -3), ENAMEL.light, 2);
  line(...along(0.53, 4), ...along(0.96, 3), ENAMEL.shade, 2);
  for (const u of [0.62, 0.68, 0.74]) line(...along(u, -5), ...along(u, 5), ENAMEL.shade);
  rect(...along(0, 0), 2, 2, GLOW);
  spring(true);
  // Reel of solder, its loose end lying on the mat.
  knob(286, 130, 11, STEEL);
  for (const r of [8, 5])
    for (let a = 0; a < 6.3; a += 0.2) rect(286 + r * Math.cos(a), 130 + r * Math.sin(a), 1, 1, STEEL.deep);
  knob(286, 130, 3, SLATE);
  path(
    [
      [278, 137],
      [270, 144],
      [260, 143],
      [257, 136],
      [263, 131],
      [268, 135],
      [262, 142],
      [250, 140],
    ],
    STEEL.light,
    1,
  );
}

function paintDashboard(g) {
  const {rect, block, shadow} = g;
  const {x, y, w, h} = SCREEN;
  shadow(x - 6, y - 6, w + 12, h + 14, 6);
  block(x + w / 2 - 9, y + h + 4, 18, 9, SLATE);
  block(x + w / 2 - 27, y + h + 11, 54, 8, SLATE, {depth: 1});
  block(x - 6, y - 6, w + 12, h + 12, SLATE, {depth: 2});
  rect(x - 2, y - 2, w + 4, h + 4, INK);
  rect(x, y, w, h, '#0d0a2a');
  for (let i = x + 5; i < x + w; i += 12) for (let j = y + 5; j < y + h; j += 2) rect(i, j, 1, 1, '#2a2260');
  for (let j = y + 10; j < y + h; j += 11) for (let i = x + 1; i < x + w; i += 2) rect(i, j, 1, 1, '#2a2260');
  rect(x + w - 2, y + h + 3, 2, 2, LEAF.glint);
}

/** Paints the whole bench. */
export function paintCircuit(g) {
  paintBench(g);
  paintTray(g);
  paintArduino(g);
  paintLinks(g);
  paintChip(g);
  paintPi(g);
  paintCables(g);
  paintInterfaces(g);
  paintJumpers(g);
  paintPh(g);
  paintTemperature(g);
  paintNutrients(g);
  paintWater(g);
  paintIron(g);
  paintDashboard(g);
  paintSpares(g);
  g.light(95, 26, 120, 110);
}
