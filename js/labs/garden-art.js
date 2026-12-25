// The indoor garden, painted on the shared sheet: a steel rack with a grow
// light, three lettuces in net pots over a water tank, four probes standing
// between the roots and their cables running out to the controller.
import {
  INK,
  LAMP,
  GLOW,
  WHITE,
  NIGHT,
  STEEL,
  BRASS,
  IVORY,
  LEAF,
  SLATE,
  TEAL,
  RED,
  WOOD,
  SHEET,
  inked,
  noise,
} from './pixels.js';
import {COLORS} from './circuit-layout.js';

export const WATER = {x: 62, y: 143, w: 178, bottom: 184};
export const PLANTS = [
  {x: 90, y: 111, size: 0.98},
  {x: 148, y: 111, size: 1.08},
  {x: 206, y: 111, size: 0.93},
];
/** The grow light's segments, and the controller's three LEDs. */
export const SEGMENTS = Array.from({length: 9}, (_, i) => 72 + i * 19);
export const LEDS = [261, 267, 273].map(x => [x, 169]);

// Each probe stands in a gap between two clumps of roots.
const PROBES = [
  {key: 'ph', x: 110, top: 135},
  {key: 'temperature', x: 126, top: 135},
  {key: 'nutrients', x: 169, top: 135},
  {key: 'water', x: 185, top: 135},
];

/** Each probe's cable, from its cap, behind the net pots, to its pin. */
export const CABLES = PROBES.map(({key, x}, i) => {
  const run = 133 - i * 3;
  const turn = 249 - i * 3;
  const pin = 141 + i * 5;
  return {
    key,
    points: [
      [x, 136],
      [x, run],
      [turn, run],
      [turn, pin],
      [256, pin],
    ],
  };
});

// The town's brickwork, in the colours it has after dark.
const WALL = {deep: '#100a2c', shade: '#1e1246', fill: '#27154e', light: '#341c5c'};

function paintRoom({rect, bricks, planks, dither, pool, lantern}) {
  bricks(0, 0, SHEET.w, 144, {seed: 9, m: WALL});
  dither(0, 0, SHEET.w, 10, NIGHT[0], 8);
  // Panelled wall under a wooden rail.
  rect(0, 146, SHEET.w, 52, '#2a1240');
  for (let x = 6; x < SHEET.w; x += 16) {
    rect(x, 150, 1, 48, '#190a2c');
    rect(x + 1, 150, 1, 48, '#3c1c54');
  }
  rect(0, 144, SHEET.w, 3, WOOD.fill);
  rect(0, 144, SHEET.w, 1, WOOD.light);
  rect(0, 147, SHEET.w, 1, INK);
  planks(0, 198, SHEET.w, 22, {board: 11, seed: 31});
  rect(0, 197, SHEET.w, 1, INK);
  pool(22, 52, 44, 56, {alpha: 0.24, bottom: 143});
  lantern(22, 34);
}

// Two bottles of nutrient feed, A and B, standing on the floor.
function paintFeed({rect, block, shadow}) {
  for (const [x, m, mark] of [
    [8, TEAL, 'A'],
    [25, RED, 'B'],
  ]) {
    shadow(x, 176, 13, 27, 4);
    block(x + 3, 170, 7, 7, SLATE);
    block(x, 176, 13, 27, m);
    rect(x + 2, 184, 9, 11, IVORY.fill);
    rect(x + 2, 194, 9, 1, IVORY.shade);
    // The letter, in whole pixels.
    const rows = mark === 'A' ? ['010', '101', '111', '101', '101'] : ['110', '101', '110', '101', '110'];
    rows.forEach((row, j) =>
      [...row].forEach((bit, i) => bit === '1' && rect(x + 5 + i, 187 + j, 1, 1, INK)),
    );
  }
}

// A square steel tube, lit from the left and from above.
function tube({rect}, x, y, w, h) {
  rect(x, y, w, h, INK);
  rect(x + 1, y + 1, w - 2, h - 2, SLATE.fill);
  if (w < h) {
    rect(x + 1, y + 1, 2, h - 2, SLATE.light);
    rect(x + 1, y + 1, 1, h - 2, SLATE.glint);
    rect(x + w - 3, y + 1, 2, h - 2, SLATE.shade);
  } else {
    rect(x + 1, y + 1, w - 2, 2, SLATE.light);
    rect(x + 1, y + 1, w - 2, 1, SLATE.glint);
    rect(x + 1, y + h - 3, w - 2, 2, SLATE.shade);
  }
}

function paintRack(g) {
  const {rect, block, shadow} = g;
  shadow(48, 197, 214, 5, 4);
  for (const x of [46, 250]) {
    tube(g, x, 10, 10, 190);
    block(x - 3, 197, 16, 7, SLATE);
    for (const y of [17, 122, 190]) {
      rect(x + 4, y, 2, 2, STEEL.light);
      rect(x + 5, y + 1, 1, 1, INK);
    }
  }
  tube(g, 42, 5, 222, 10);
  for (const x of [46, 250]) block(x - 2, 4, 14, 13, STEEL);
  tube(g, 56, 188, 196, 9);
  // The lamp's hood, on two short drops.
  for (const x of [86, 214]) tube(g, x, 15, 4, 8);
  block(62, 21, 180, 7, SLATE);
  rect(68, 28, 168, 4, INK);
}

// A net pot seen from the front: a rim under the tray and open slats below.
function paintPot({rect, trapezoid}, x) {
  trapezoid([x - 11, x + 12, 126], [x - 8, x + 9, 140], INK);
  trapezoid([x - 10, x + 11, 126], [x - 7, x + 8, 139], SLATE.shade);
  for (let dx = -7; dx <= 6; dx += 4) rect(x + dx, 128, 2, 9, INK);
  rect(x - 9, 128, 1, 8, SLATE.glint);
  rect(x - 10, 126, 21, 1, SLATE.light);
}

// A tap root with finer ones branching off it, pale where they leave the pot.
function paintRoots({rect}, x, seed) {
  for (let strand = 0; strand < 5; strand++) {
    let at = x - 4 + strand * 2;
    const drift = (strand - 2) * 0.22;
    const long = (strand === 2 ? 36 : 17) + Math.floor(noise(seed + strand) * 14);
    for (let y = 139; y < 139 + long; y++) {
      at += drift * noise(seed + y) + Math.sin(y * 0.35 + strand * 2 + seed) * 0.45;
      const deep = (y - 139) / long;
      rect(at, y, 1, 1, deep < 0.25 ? IVORY.fill : deep < 0.65 ? IVORY.shade : '#5f8e9c');
      const hair = noise(seed + strand * 57 + y);
      if (hair < 0.2) {
        const side = hair < 0.1 ? -1 : 1;
        rect(at + side, y + 1, 1, 1, '#5f8e9c');
        rect(at + side * 2, y + 2, 1, 1, '#4a7c8c');
      }
    }
  }
}

function paintTank(g) {
  const {rect, block, glass, dither, disc} = g;
  rect(58, 135, 186, 54, INK);
  rect(59, 136, 184, 52, '#1b2350');
  rect(59, WATER.y, 184, 45, TEAL.shade);
  rect(59, WATER.y + 14, 184, 31, TEAL.deep);
  dither(59, WATER.y + 10, 184, 4, TEAL.deep, 8);
  rect(59, 183, 184, 5, '#061a2a');
  for (let i = 0; i < 70; i++) {
    const x = 61 + noise(i + 40) * 178;
    rect(x, 183 + noise(i + 70) * 4, 2, 1, i % 3 ? SLATE.light : STEEL.shade);
  }
  PLANTS.forEach(({x}, i) => paintRoots(g, x, i * 100 + 7));
  rect(59, WATER.y, 184, 1, TEAL.glint);
  rect(59, WATER.y + 1, 184, 1, TEAL.light);
  // The pump on the floor of the tank and its riser to the tray.
  block(62, 171, 21, 13, STEEL);
  disc(75, 177, 4, INK);
  disc(75, 177, 3, SLATE.fill);
  rect(74, 176, 2, 2, STEEL.glint);
  rect(64, 181, 5, 2, TEAL.fill);
  rect(65, 123, 5, 50, INK);
  rect(66, 123, 3, 49, TEAL.fill);
  rect(66, 123, 1, 49, TEAL.glint);
  glass(59, 137, 184, 50, 'rgba(120,200,255,.07)');
  rect(58, 135, 186, 1, STEEL.light);
}

// One lettuce leaf from (x, y) along `angle`, `long` pixels: a ruffled blade
// with a midrib and side veins, its upper left half catching the light.
function leaf({rect}, x, y, angle, long, wide, tone) {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const inside = (px, py) => {
    const along = ((px - x) * ux + (py - y) * uy) / long;
    if (along <= 0 || along >= 1) return null;
    const across = (px - x) * -uy + (py - y) * ux;
    const ruffle = 1 + 0.11 * Math.sin(along * 19 + angle * 7);
    const half = wide * Math.sin(Math.PI * along ** 0.95) ** 0.7 * (0.55 + 0.6 * along) * ruffle;
    return Math.abs(across) <= Math.max(along < 0.3 ? 1 : 0, half) ? {along, across, half} : null;
  };
  const reach = Math.ceil(long + wide);
  for (let py = Math.floor(y - reach); py <= y + reach; py++) {
    for (let px = Math.floor(x - reach); px <= x + reach; px++) {
      const at = inside(px, py);
      if (!at) continue;
      const edge = !inside(px - 1, py) || !inside(px + 1, py) || !inside(px, py - 1) || !inside(px, py + 1);
      const lit = at.across * (ux >= 0 ? 1 : -1) < 0;
      let color = lit ? tone[2] : tone[1];
      if (!lit && at.across !== 0 && inked(px, py, 4) && at.along < 0.45) color = tone[0];
      if (lit && Math.abs(at.across) > at.half * 0.55 && at.along > 0.5) color = tone[3];
      const vein = Math.abs((at.along * long - Math.abs(at.across) * 0.9) % 5) < 0.9;
      if (vein && Math.abs(at.across) < at.half * 0.6 && at.along > 0.2 && at.along < 0.8) color = tone[3];
      if (Math.abs(at.across) < 0.6 && at.along < 0.82) color = tone[4];
      rect(px, py, 1, 1, edge ? LEAF.deep : color);
    }
  }
}

// Back leaves stand tall and darker, front leaves splay low and bright:
// [angle in turns, length, half width, row]
const HEAD = [
  [-0.325, 50, 10, 0],
  [-0.18, 48, 10, 0],
  [-0.25, 63, 11, 0],
  [-0.425, 33, 8, 1],
  [-0.075, 33, 8, 1],
  [-0.295, 46, 10, 1],
  [-0.205, 41, 10, 1],
  [-0.49, 21, 6, 2],
  [-0.01, 21, 6, 2],
  [-0.37, 29, 9, 2],
  [-0.135, 28, 9, 2],
  [-0.262, 29, 10, 2],
];
const TONES = [
  [LEAF.deep, LEAF.shade, LEAF.fill, LEAF.light, '#4a9c62'],
  [LEAF.shade, LEAF.fill, LEAF.light, '#4fae5c', '#8fd88c'],
  [LEAF.fill, '#3c9a50', '#5cb658', '#92d468', '#d4f2a4'],
];

function paintLettuce(g, {x, y, size}, seed) {
  HEAD.forEach(([turn, long, wide, row], i) => {
    const angle = (turn + (noise(seed + i) - 0.5) * 0.045) * Math.PI * 2;
    const reach = long * size * (0.93 + 0.14 * noise(seed + i + 40));
    leaf(g, x, y, angle, reach, wide * size, TONES[row]);
  });
}

function paintTray(g) {
  const {rect, block, shadow} = g;
  shadow(58, 113, 188, 12, 3);
  block(58, 112, 188, 11, IVORY, {depth: 3});
  for (const {x} of PLANTS) {
    rect(x - 13, 111, 27, 4, INK);
    rect(x - 12, 112, 25, 2, SLATE.shade);
    for (let dx = -10; dx <= 9; dx += 4) rect(x + dx, 112, 2, 2, SLATE.light);
  }
}

// Each probe keeps the shape it has on the circuit bench, stood on end.
function paintProbe({rect, block, disc}, {key, x, top}) {
  const [color, light] = COLORS[key];
  rect(x - 2, top, 5, 4, INK);
  rect(x - 1, top + 1, 3, 2, color);
  if (key === 'ph') {
    block(x - 4, top + 3, 9, 6, {fill: '#9a48c0', light: '#e09cff', shade: '#4e2070'});
    block(x - 3, top + 8, 7, 18, IVORY);
    disc(x, top + 30, 5, INK);
    disc(x, top + 30, 4, '#57b6d4');
    disc(x - 1, top + 29, 2, '#a8ecf4');
    for (const dx of [-5, 5]) rect(x + dx, top + 27, 1, 10, SLATE.deep);
    rect(x - 5, top + 36, 11, 1, SLATE.deep);
  } else if (key === 'temperature') {
    block(x - 3, top + 3, 7, 10, SLATE);
    rect(x - 2, top + 7, 5, 2, color);
    rect(x - 3, top + 13, 6, 26, INK);
    rect(x - 2, top + 13, 4, 25, STEEL.fill);
    rect(x - 2, top + 13, 1, 25, STEEL.glint);
    rect(x + 1, top + 13, 1, 25, STEEL.shade);
  } else if (key === 'nutrients') {
    block(x - 4, top + 3, 9, 17, SLATE);
    rect(x - 3, top + 9, 7, 3, color);
    block(x - 6, top + 19, 13, 17, SLATE);
    rect(x - 3, top + 27, 7, 8, '#05030f');
    for (const dx of [-2, 1]) rect(x + dx, top + 27, 2, 5, BRASS.light);
  } else {
    block(x - 5, top + 3, 11, 36, RED, {outline: INK});
    rect(x - 3, top + 15, 1, 21, BRASS.light);
    rect(x + 3, top + 18, 1, 20, BRASS.light);
    for (let i = 0; i < 6; i++) rect(x - 3 + (i % 2), top + 17 + i * 4, 6, 1, BRASS.glint);
    rect(x - 2, top + 6, 5, 5, SLATE.deep);
  }
}

function paintController(g) {
  const {rect, block, shadow} = g;
  shadow(255, 134, 35, 46, 3);
  block(255, 134, 35, 46, LEAF, {depth: 2});
  for (let i = 0; i < 4; i++) {
    rect(255, 140 + i * 5, 3, 3, BRASS.fill);
    rect(255, 140 + i * 5, 3, 1, BRASS.glint);
  }
  block(264, 143, 19, 17, SLATE);
  for (let y = 146; y < 158; y += 3) {
    rect(262, y, 2, 1, STEEL.light);
    rect(283, y, 2, 1, STEEL.light);
  }
  rect(268, 147, 11, 1, SLATE.glint);
  rect(268, 151, 7, 1, SLATE.glint);
  for (const [x, y] of LEDS) rect(x - 1, y - 1, 5, 5, INK);
  for (const [x, y] of [
    [258, 136],
    [284, 136],
    [258, 175],
    [284, 175],
  ])
    rect(x, y, 3, 3, BRASS.light);
  rect(264, 174, 18, 4, INK);
  rect(265, 175, 16, 2, STEEL.light);
}

/** The room, the rack and everything on it. The lamp's light is added live. */
export function paintGarden(g) {
  const {cable, rect} = g;
  paintRoom(g);
  paintFeed(g);
  paintRack(g);
  paintTank(g);
  // Power up to the grow light, down the outside of the right post.
  cable(
    [
      [241, 24],
      [264, 24],
      [268, 30],
      [268, 116],
      [276, 122],
      [276, 134],
    ],
    SLATE.fill,
    SLATE.light,
    2,
  );
  for (const probe of PROBES) paintProbe(g, probe);
  for (const {key, points} of CABLES) cable(points, ...COLORS[key], 1);
  for (const {x} of PLANTS) paintPot(g, x);
  // A clip on the tank's rim holds each probe.
  for (const {x} of PROBES) {
    rect(x - 3, 141, 7, 3, INK);
    rect(x - 2, 142, 5, 1, STEEL.light);
  }
  paintTray(g);
  PLANTS.forEach((plant, i) => paintLettuce(g, plant, i * 17 + 3));
  paintController(g);
}

/** The grow light and what it falls on. */
export function paintLight({rect, pool, ctx}, flicker) {
  for (const x of SEGMENTS) {
    rect(x, 29, 14, 2, GLOW);
    rect(x, 31, 14, 1, LAMP);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  pool(152, 34, 120, 110, {rgb: '255,160,70', alpha: 0.34 + 0.02 * flicker, top: 32, bottom: 112});
  ctx.restore();
  rect(70, 27, 164, 1, WHITE);
}

/** With the light off the room is left to the evening and the controller. */
export function paintDark({rect}) {
  rect(0, 0, SHEET.w, SHEET.h, 'rgba(10,6,40,.56)');
  for (const x of SEGMENTS) rect(x, 29, 14, 2, SLATE.light);
}
