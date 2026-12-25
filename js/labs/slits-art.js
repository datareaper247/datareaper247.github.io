// The physics lab around the experiment: brickwork and a chalkboard, then the
// dark box that keeps stray light out, the source, the barrier and the screen.
import {HALF_HEIGHT as HALF, intensity} from './interference.js';
import {SHEET, INK, SHADOW, WHITE, LAMP, GLOW, BRASS, ENAMEL, IVORY, SLATE, STEEL, WOOD} from './pixels.js';

/** The detector screen: left edge, top edge and width, in sheet pixels. */
export const SCREEN = {x: 222, y: 10, w: 44};
export const CENTRE = SCREEN.y + HALF;

const TABLE = 198;
const BOX = {x: 86, y: 3, w: 222, h: 195};

function paintWall({bricks, pool, dither}) {
  bricks(0, 0, BOX.x, TABLE, {seed: 8});
  pool(64, 92, 92, 96, {alpha: 0.34, bottom: TABLE});
  dither(0, 0, BOX.x, 26, '#150a2a', 7);
  dither(0, TABLE - 20, BOX.x, 20, '#150a2a', 6);
}

// A sketch of the pattern to expect, chalked from the same formula.
function paintChalkboard({rect, block, shadow, path, disc}) {
  shadow(5, 8, 76, 52, 6);
  block(5, 8, 76, 52, WOOD, {depth: 2});
  rect(9, 12, 68, 44, INK);
  rect(10, 13, 67, 43, '#123640');
  for (let i = 0; i < 40; i++) rect(12 + ((i * 29) % 62), 15 + ((i * 17) % 38), 3, 1, '#17434c');
  rect(13, 48, 62, 1, '#7fa9a6');
  const curve = [];
  for (let i = 0; i <= 60; i++) curve.push([14 + i, 47 - Math.round(26 * intensity((i - 30) * 2.2, true))]);
  path(curve, '#e8f3ee', 1);
  for (let i = 0; i <= 60; i += 4)
    rect(14 + i, 47 - Math.round(26 * intensity((i - 30) * 2.2, false)), 2, 1, '#ffe9a8');
  rect(16, 17, 14, 1, '#7fa9a6');
  rect(16, 20, 9, 1, '#7fa9a6');
  block(28, 57, 9, 3, IVORY);
  block(40, 57, 6, 3, {fill: '#ffd98a', light: '#fff0c0', shade: '#c08a3c'});
  disc(8, 11, 1, BRASS.glint);
  disc(77, 11, 1, BRASS.glint);
}

// The dark box: black felt inside a brass-cornered steel frame.
function paintBox({rect, block, shadow, dither}) {
  const {x, y, w, h} = BOX;
  shadow(x, y, w - 4, h - 3, 5);
  block(x, y, w, h, STEEL);
  rect(x + 3, y + 3, w - 6, h - 5, INK);
  rect(x + 4, y + 4, w - 8, h - 7, '#0f0a27');
  dither(x + 4, y + 4, w - 8, 10, '#070416', 8);
  dither(x + 4, y + 4, 10, h - 7, '#070416', 8);
  for (let i = 0; i < 420; i++)
    rect(x + 5 + ((i * 89) % (w - 11)), y + 5 + ((i * 37) % (h - 11)), 1, 1, '#1b1340');
  for (const [cx, cy] of [
    [x, y],
    [x + w - 9, y],
  ]) {
    block(cx, cy, 9, 9, BRASS);
    rect(cx + 4, cy + 4, 2, 2, BRASS.deep);
  }
}

// A steel breadboard with its grid of threaded holes, on a wooden bench.
function paintTable({rect, planks, brushed, pool}) {
  rect(0, TABLE, SHEET.w, 1, STEEL.glint);
  brushed(0, TABLE + 1, SHEET.w, 11, {...STEEL, fill: '#4c4778', light: '#6a64a0', shade: '#38335c'}, 9);
  for (let x = 5; x < SHEET.w; x += 9) {
    for (const y of [TABLE + 3, TABLE + 8]) {
      rect(x, y, 2, 2, SLATE.deep);
      rect(x, y + 2, 2, 1, STEEL.shade);
    }
  }
  rect(0, TABLE + 12, SHEET.w, 2, INK);
  planks(0, TABLE + 14, SHEET.w, SHEET.h - TABLE - 14, {board: 8, seed: 4});
  pool(40, TABLE + 2, 80, 26, {alpha: 0.3});
}

// A brass lamp housing with a nozzle that fires one particle at a time.
function paintSource({rect, block, disc, knob, shadow, cable}) {
  cable(
    [
      [10, 108],
      [5, 118],
      [6, 172],
      [3, 186],
      [3, 198],
    ],
    SLATE.fill,
    SLATE.light,
    2,
  );
  shadow(20, 118, 9, 72, 4);
  block(21, 118, 8, 76, STEEL);
  rect(24, 120, 1, 70, STEEL.glint);
  block(18, 150, 14, 7, BRASS);
  shadow(11, 188, 28, 8, 4);
  block(11, 188, 28, 8, BRASS, {depth: 2});
  shadow(8, 87, 34, 32, 6);
  block(8, 87, 34, 32, ENAMEL, {depth: 3});
  block(11, 80, 28, 8, IVORY);
  for (let x = 15; x < 36; x += 4) rect(x, 82, 2, 4, IVORY.deep);
  block(18, 73, 12, 8, BRASS);
  block(41, 94, 9, 17, BRASS);
  rect(44, 95, 1, 15, BRASS.shade);
  rect(49, 99, 2, 7, INK);
  knob(21, 103, 9, BRASS);
  disc(21, 103, 5, '#4e2524');
  disc(21, 103, 3, LAMP);
  rect(19, 101, 2, 2, GLOW);
  for (const [x, y] of [
    [11, 90],
    [37, 90],
    [11, 113],
    [37, 113],
  ])
    rect(x, y, 2, 2, BRASS.glint);
}

function paintScreenFrame({rect, block, shadow}) {
  const {x, y, w} = SCREEN;
  shadow(x - 6, y - 5, w + 12, 2 * HALF + 10, 5);
  block(x - 6, y - 5, w + 12, 2 * HALF + 10, IVORY, {depth: 2});
  rect(x - 2, y - 2, w + 4, 2 * HALF + 4, INK);
  rect(x, y, w, 2 * HALF, '#0d0a2a');
  for (let at = y + 2; at < y + 2 * HALF; at += 11) rect(x - 5, at, 3, 1, IVORY.shade);
  // Tally axis beside the screen.
  rect(x + w + 9, y, 1, 2 * HALF, STEEL.shade);
  for (let at = y; at <= y + 2 * HALF; at += 23) rect(x + w + 7, at, 2, 1, STEEL.shade);
}

export function paintLab(g) {
  paintWall(g);
  paintChalkboard(g);
  paintBox(g);
  paintTable(g);
  paintSource(g);
  paintScreenFrame(g);
  g.lantern(68, 70, 6);
  g.light(68, 80, 56, 62);
}

// The barrier is painted every frame, over the waves, so the shutter can move.
export function paintBarrier({rect, block, dither}, bothOpen) {
  rect(101, 10, 16, 188, SHADOW);
  block(99, 8, 16, 185, SLATE);
  dither(101, 10, 5, 181, SLATE.light, 5);
  rect(100, 9, 2, 183, SLATE.glint);
  for (let y = 16; y < 188; y += 14) rect(108, y, 2, 2, SLATE.deep);
  block(96, 4, 22, 8, BRASS);
  block(96, 190, 22, 9, BRASS, {depth: 1});
  [CENTRE - 17, CENTRE + 17].forEach((y, lower) => {
    block(96, y - 8, 22, 17, BRASS);
    rect(99, y - 4, 16, 9, INK);
    if (lower && !bothOpen) {
      // A wooden shutter drawn across the lower slit.
      block(94, y - 9, 13, 19, WOOD, {depth: 2});
      rect(98, y - 7, 1, 15, WOOD.deep);
      rect(102, y - 7, 1, 15, WOOD.deep);
      block(95, y - 2, 5, 4, STEEL);
    } else {
      rect(100, y - 3, 17, 7, '#3a2038');
      rect(108, y - 2, 9, 5, LAMP);
      rect(113, y - 1, 4, 3, GLOW);
      rect(115, y, 2, 1, WHITE);
    }
  });
}
