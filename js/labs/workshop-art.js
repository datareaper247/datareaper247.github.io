// The workshop: its fixed furniture, the little windmill and the robot.
import {SHEET, INK, SHADOW, LAMP, ORANGE, ENAMEL, IVORY, WOOD, STEEL} from './pixels.js';

/** Where the floor meets the wall. */
const HORIZON = 172;

// The town's brickwork above, boarded wainscot below and a roof beam across.
function paintWall({rect, bricks, planks, dither, block}) {
  bricks(0, 16, SHEET.w, HORIZON - 16, {seed: 12});
  dither(0, 24, SHEET.w, 30, INK, 7);
  dither(0, 54, SHEET.w, 14, INK, 3);
  rect(0, 126, SHEET.w, 46, WOOD.shade);
  for (let x = 0; x < SHEET.w; x += 16) {
    rect(x, 130, 1, 42, WOOD.deep);
    rect(x + 1, 130, 1, 42, WOOD.fill);
    for (let i = 0; i < 4; i++) rect(x + 4 + ((i * 7) % 9), 134 + ((x * 3 + i * 11) % 32), 1, 5, WOOD.deep);
  }
  rect(0, 125, SHEET.w, 2, WOOD.glint);
  rect(0, 127, SHEET.w, 2, WOOD.light);
  rect(0, 129, SHEET.w, 2, WOOD.deep);
  planks(0, 0, SHEET.w, 17, {board: 17, seed: 31});
  rect(0, 17, SHEET.w, 3, 'rgba(10,4,32,.55)');
  for (let x = 24; x < SHEET.w; x += 74) block(x, -2, 9, 22, {...WOOD, fill: WOOD.shade});
  for (const x of [10, 130, 296]) rect(x, 8, 2, 2, STEEL.light);
}

// Planks running towards the viewer.
function paintFloor({rect, line, planks, dither}) {
  planks(0, HORIZON, SHEET.w, SHEET.h - HORIZON, {board: 12, seed: 17, grain: 11});
  rect(0, HORIZON, SHEET.w, 2, INK);
  dither(0, HORIZON + 2, SHEET.w, 4, SHADOW, 8);
  for (let x = -40; x <= SHEET.w + 40; x += 44)
    line(155 + (x - 155) * 0.8, HORIZON + 2, x, SHEET.h, 'rgba(34,9,42,.55)');
}

// The evening outside is the one in the canal painting.
function paintWindow({rect, block, shadow, disc, line}) {
  shadow(24, 28, 56, 36, 5);
  block(24, 28, 56, 36, IVORY);
  const sky = ['#2d1651', '#4d2263', '#702f6e', '#ae456b', '#db5053', '#f07c4c'];
  sky.forEach((color, i) => rect(28, 32 + i * 3, 48, 3, color));
  disc(60, 48, 6, LAMP);
  rect(28, 49, 48, 11, '#1c1143');
  for (const [x, w, h] of [
    [28, 9, 7],
    [37, 6, 11],
    [44, 8, 5],
    [66, 10, 8],
  ]) {
    rect(x, 50 - h, w, h, '#22103a');
    rect(x + 2, 52 - h, 2, 2, LAMP);
  }
  line(54, 38, 54, 50, '#1c1143');
  line(50, 34, 58, 42, '#1c1143');
  line(58, 34, 50, 42, '#1c1143');
  for (let y = 53; y < 60; y += 2) rect(55 + (y % 3), y, 11 - (y - 53), 1, ORANGE);
  rect(51, 32, 2, 28, IVORY.fill);
  rect(28, 44, 48, 1, IVORY.fill);
  block(21, 63, 62, 5, WOOD, {depth: 1});
}

function paintWallDetails(g) {
  const {rect, disc, line, path, glow} = g;
  paintWindow(g);
  path(
    [
      [150, 25],
      [166, 34],
      [186, 39],
      [208, 39],
      [232, 34],
      [250, 25],
    ],
    '#4b416b',
    1,
  );
  [
    [160, 31],
    [176, 37],
    [194, 40],
    [214, 39],
    [232, 35],
  ].forEach(([x, y], i) => {
    glow(x, y + 3, 6, '255,196,92', 0.4);
    rect(x - 1, y, 3, 2, '#55496e');
    disc(x, y + 3, 1, i % 2 ? '#ffc45c' : '#ffe9a8');
  });
  disc(285, 44, 12, INK);
  disc(285, 44, 11, '#c98a54');
  disc(285, 44, 9, '#f6f3ea');
  line(285, 44, 285, 38, INK);
  line(285, 44, 289, 46, INK);
  rect(284, 43, 3, 3, '#f47b45');
}

function paintDraftingDesk(g) {
  const {rect, block, disc, line, trapezoid, shadow, dither} = g;
  shadow(8, 92, 62, 52, 6);
  dither(12, 178, 58, 5, SHADOW, 8);
  // Spec: a drafting desk with a blueprint of the windmill.
  for (const x of [14, 60]) block(x, 142, 6, 38, WOOD);
  block(14, 164, 52, 5, {fill: '#6d3b36', light: '#a5654a'});
  block(8, 92, 62, 52, WOOD);
  rect(12, 96, 54, 42, '#1d4fa8');
  rect(12, 96, 54, 1, '#8fb4ff');
  rect(12, 137, 54, 1, '#123474');
  for (let x = 18; x < 66; x += 8) rect(x, 97, 1, 40, '#2a5cb8');
  for (let y = 103; y < 137; y += 8) rect(13, y, 52, 1, '#2a5cb8');
  trapezoid([24, 38, 134], [27, 35, 118], '#d8e6ff');
  trapezoid([26, 36, 133], [29, 33, 120], '#1d4fa8');
  rect(30, 127, 3, 6, '#d8e6ff');
  for (const [dx, dy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    line(31, 115, 31 + dx * 11, 115 + dy * 11, '#f6f3ea');
    line(31 + dx * 5, 115 + dy * 5, 31 + dx * 5 - dy * 3, 115 + dy * 5 + dx * 3, '#f6f3ea');
    line(31 + dx * 11, 115 + dy * 11, 31 + dx * 11 - dy * 3, 115 + dy * 11 + dx * 3, '#f6f3ea');
    line(
      31 + dx * 5 - dy * 3,
      115 + dy * 5 + dx * 3,
      31 + dx * 11 - dy * 3,
      115 + dy * 11 + dx * 3,
      '#f6f3ea',
    );
  }
  disc(31, 115, 2, '#fff');
  for (let y = 102; y < 126; y += 5) rect(48, y, 14 - (y % 3) * 2, 2, '#b9d0ff');
  rect(48, 129, 4, 4, '#ffc45c');
  rect(55, 129, 7, 2, '#b9d0ff');
  rect(34, 93, 8, 5, '#c99a3e');
  rect(36, 93, 4, 2, '#ffe08a');
  block(10, 142, 58, 6, {fill: '#a5654a', light: '#d99a6a', shade: '#6d3b36'});
  rect(20, 140, 18, 3, '#ffc45c');
  rect(36, 140, 3, 3, '#f47b45');
  block(50, 137, 10, 7, {fill: '#f6f3ea', light: '#fff', shade: '#9a93b8'});
}

function paintDeskLamp(g) {
  const {rect, line, polygon} = g;
  // Desk lamp.
  line(12, 92, 9, 76, INK, 4);
  line(9, 76, 22, 70, INK, 4);
  line(12, 92, 9, 76, '#c99a3e', 2);
  line(9, 76, 22, 70, '#c99a3e', 2);
  polygon(
    [
      [17, 68],
      [29, 64],
      [37, 77],
      [22, 82],
    ],
    INK,
  );
  polygon(
    [
      [19, 70],
      [28, 67],
      [34, 76],
      [23, 79],
    ],
    '#2f8f5b',
  );
  line(20, 70, 27, 68, '#69d38b');
  rect(25, 79, 10, 3, '#fff0b0');
  polygon(
    [
      [25, 82],
      [36, 79],
      [58, 96],
      [22, 96],
    ],
    'rgba(255,214,110,.13)',
  );
}

function paintBuildBench(g) {
  const {rect, block, disc, polygon, shadow, dither} = g;
  shadow(96, 72, 70, 44, 6);
  dither(98, 178, 76, 5, SHADOW, 8);
  // Build: pegboard with tools, hanging lamp, stout bench with a vice.
  block(96, 72, 70, 44, {fill: '#3b2a55', light: '#6a5390', shade: '#231840'});
  for (let y = 78; y < 112; y += 6) for (let x = 102; x < 162; x += 6) rect(x, y, 1, 1, '#1a1033');
  block(102, 78, 16, 7, {fill: '#8a90b0', light: '#fff', shade: '#4b516e'});
  block(108, 84, 4, 24, {fill: '#b9713f', light: '#e6a366', shade: '#7a4326'});
  disc(128, 82, 5, '#c7cbe0');
  rect(126, 77, 4, 5, '#3b2a55');
  block(126, 85, 5, 22, STEEL);
  polygon(
    [
      [137, 80],
      [160, 92],
      [158, 98],
      [137, 96],
    ],
    INK,
  );
  polygon(
    [
      [138, 82],
      [158, 93],
      [156, 96],
      [138, 94],
    ],
    '#c7cbe0',
  );
  for (let i = 0; i < 5; i++) rect(139 + i * 4, 95, 2, 2, '#c7cbe0');
  block(134, 79, 7, 19, {fill: '#f47b45', light: '#ffb36e', shade: '#a4492a'});
  for (const x of [142, 150, 156]) {
    rect(x, 101, 2, 9, '#c7cbe0');
    rect(x - 1, 108, 4, 6, x === 150 ? '#2f63c4' : '#d64a3a');
  }
  g.lantern(133, 46, 28);
  g.light(133, 90, 70, 80);
  g.shadow(104, 150, 66, 30, 4);
  for (const x of [102, 160]) block(x, 150, 8, 30, WOOD);
  block(106, 164, 58, 6, {fill: '#6d3b36', light: '#a5654a', shade: '#44222b'});
  block(114, 154, 22, 11, {fill: '#c8434a', light: '#ff8a80', shade: '#7e2533'});
  rect(122, 156, 6, 2, '#ffe08a');
  block(140, 157, 14, 8, {fill: '#2f8f5b', light: '#69d38b', shade: '#1b5a39'});
  block(96, 143, 76, 10, {fill: '#c98a54', light: '#f0b97c', shade: '#86513a'});
  rect(98, 149, 72, 1, '#86513a');
  block(160, 134, 12, 10, {fill: '#55496e', light: '#a99cc8', shade: '#332a4a'});
  rect(156, 137, 5, 3, '#c7cbe0');
  rect(155, 133, 2, 11, '#c7cbe0');
}

function paintCheckGate(g) {
  const {rect, block, disc, dither, shadow} = g;
  shadow(186, 98, 66, 24, 5);
  dither(188, 179, 68, 5, SHADOW, 8);
  // Check: an enamel gate with a dial and a signal lamp.
  for (const x of [190, 238]) {
    block(x, 108, 10, 70, ENAMEL);
    rect(x + 7, 110, 2, 66, ENAMEL.shade);
    block(x - 2, 174, 14, 7, {fill: '#55496e', light: '#a99cc8', shade: '#332a4a'});
    for (let y = 130; y < 170; y += 12) rect(x + 3, y, 3, 3, '#f6f3ea');
  }
  block(186, 98, 66, 24, ENAMEL);
  rect(188, 100, 62, 1, '#f6f3ea');
  rect(188, 119, 62, 1, '#f6f3ea');
  for (const x of [191, 245]) {
    rect(x, 104, 2, 2, '#f6f3ea');
    rect(x, 114, 2, 2, '#f6f3ea');
  }
  disc(219, 111, 14, INK);
  disc(219, 111, 13, '#c99a3e');
  disc(219, 111, 11, '#f6f3ea');
  for (let a = Math.PI; a <= 2 * Math.PI + 0.01; a += Math.PI / 6)
    rect(219 + 9 * Math.cos(a), 112 + 9 * Math.sin(a), 1, 1, INK);
  rect(224, 115, 5, 2, '#2f8f5b');
  rect(210, 115, 5, 2, '#f47b45');
  block(212, 92, 14, 7, {fill: '#55496e', light: '#a99cc8', shade: '#332a4a'});
  block(204, 152, 30, 8, {fill: '#8a90b0', light: '#dfe3f3', shade: '#4b516e'});
  block(214, 159, 10, 18, {fill: '#55496e', light: '#8d80ad', shade: '#332a4a'});
  block(208, 175, 22, 6, {fill: '#6a5d86', light: '#a99cc8', shade: '#332a4a'});
}

function paintShelves(g) {
  const {rect, block, line, dither} = g;
  for (const y of [101, 139, 177]) dither(268, y, 42, 5, SHADOW, 8);
  // Shelves for finished work.
  for (const y of [96, 134, 172]) {
    block(266, y, 42, 5, {fill: '#c98a54', light: '#f0b97c', shade: '#86513a'});
    line(270, y + 5, 270, y + 11, '#86513a', 2);
    line(302, y + 5, 302, y + 11, '#86513a', 2);
  }
  for (const x of [266, 305]) rect(x, 66, 3, 112, '#54281f');
}

export function paintWorkshop(g) {
  paintWall(g);
  paintFloor(g);
  paintWallDetails(g);
  paintDraftingDesk(g);
  paintDeskLamp(g);
  paintBuildBench(g);
  paintCheckGate(g);
  paintShelves(g);
}
