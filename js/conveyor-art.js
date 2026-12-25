// The night depot: brickwork, a locker wall, the label printer, the billing
// cabinet with its queue, and the van from the canal backed up to the belt.
import {
  INK,
  SHADOW,
  WHITE,
  LAMP,
  GLOW,
  ORANGE,
  CORAL,
  SHEET,
  BRASS,
  ENAMEL,
  IVORY,
  LEAF,
  RED,
  SLATE,
  STEEL,
  WOOD,
} from './labs/pixels.js';

export const STATIONS = {dropOff: 34, label: 110, billing: 186, carrier: 262};
export const BELT = 146; // where parcels stand
export const BELT_END = 212;
export const PARCEL = {w: 20, h: 16};
export const SLIP = {w: 11, h: 14};
/** Where the loaded parcels stand inside the van, in loading order. */
export const HOLD = [
  [229, BELT],
  [250, BELT],
  [229, BELT - PARCEL.h - 1],
  [250, BELT - PARCEL.h - 1],
];
/** The scanner's signal wire to billing, and billing's chute to the floor. */
export const WIRE = [
  [110, 88],
  [110, 64],
  [171, 64],
];
export const TRAY = {left: 118, floor: 194, step: 9, shown: 8};
export const BIN = {x: 80, y: 194};
export const CHUTE_TRAY = [
  [198, 94],
  [198, 172],
  [186, 184],
];
export const CHUTE_BIN = [
  [198, 94],
  [198, 172],
  [186, 172],
  [96, 172],
  [BIN.x, 182],
];
/** The scene ends where the floor begins. */
const FLOOR = 184;

function paintWall({bricks, rect, block, dither, pool, planks, shadow}) {
  bricks(0, 12, SHEET.w, FLOOR - 12, {seed: 27});
  dither(0, 14, SHEET.w, 22, INK, 6);
  dither(0, FLOOR - 26, SHEET.w, 26, INK, 4);
  pool(72, 66, 88, 92, {alpha: 0.34, bottom: FLOOR});
  planks(0, 0, SHEET.w, 12, {board: 12, seed: 6});
  rect(0, 12, SHEET.w, 3, SHADOW);
  // Chains for the station signs.
  for (const x of Object.values(STATIONS))
    for (const side of [-12, 12]) for (let y = 12; y < 28; y += 3) rect(x + side, y, 2, 2, BRASS.shade);
  // High windows onto the evening.
  for (const x of [134, 226]) {
    shadow(x, 40, 24, 30, 4);
    block(x, 40, 24, 30, IVORY);
    ['#2d1651', '#4d2263', '#702f6e', '#ae456b'].forEach((color, i) => rect(x + 3, 43 + i * 5, 18, 5, color));
    rect(x + 3, 60, 18, 7, '#1c1143');
    rect(x + 6, 63, 2, 2, LAMP);
    rect(x + 15, 62, 2, 2, LAMP);
    rect(x + 5, 46, 1, 1, WHITE);
    rect(x + 11, 43, 2, 24, IVORY.fill);
  }
}

function paintFloor({rect, planks, dither, pool}) {
  planks(0, FLOOR, SHEET.w, SHEET.h - FLOOR, {
    board: 12,
    seed: 43,
    grain: 11,
    m: {...WOOD, shade: '#2e1a44', fill: '#3a2250', light: '#5a3a70', deep: '#1d0f30'},
  });
  rect(0, FLOOR, SHEET.w, 2, INK);
  dither(0, FLOOR + 2, SHEET.w, 4, SHADOW, 8);
  pool(72, FLOOR + 4, 92, 30, {alpha: 0.22, top: FLOOR + 2});
}

function paintLockers({rect, block, shadow, disc}) {
  shadow(10, 66, 48, 118, 5);
  block(10, 66, 48, 112, ENAMEL, {depth: 6});
  block(7, 61, 54, 7, IVORY);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 3; column++) {
      // The locker at belt height stands open, waiting for the next drop-off.
      const [left, top] = [13 + column * 14, 70 + row * 16];
      block(left, top, 14, 15, {...ENAMEL, fill: ENAMEL.shade, light: ENAMEL.light});
      rect(left + 3, top + 3, 6, 1, ENAMEL.glint);
      disc(left + 10, top + 9, 1, BRASS.glint);
    }
  }
  block(17, 134, 34, 36, SLATE);
  rect(20, 137, 28, 9, '#05030f');
  rect(20, 150, 28, 2, LAMP);
}

// The label printer stands over the belt on two steel legs.
function paintPrinter({rect, block, knob, shadow, brushed}) {
  for (const x of [88, 126]) {
    block(x, 104, 7, 76, STEEL);
    rect(x + 3, 108, 1, 68, STEEL.glint);
  }
  shadow(84, 86, 52, 22, 5);
  block(84, 86, 52, 22, IVORY, {depth: 3});
  rect(89, 92, 20, 3, SLATE.fill);
  rect(89, 98, 14, 2, IVORY.shade);
  brushed(112, 90, 1, 14, STEEL);
  knob(125, 99, 7, {...IVORY, shade: IVORY.shade});
  knob(125, 99, 3, {...RED, fill: ORANGE, shade: RED.fill});
  rect(91, 103, 2, 2, LEAF.glint);
  block(105, 82, 11, 7, BRASS);
}

function paintCabinet({rect, block, shadow, cable}) {
  cable(WIRE, SLATE.light, STEEL.light, 1);
  // The chute that carries a bill down to the queue or the bin.
  cable(CHUTE_BIN, SLATE.fill, SLATE.light, 3);
  cable(CHUTE_TRAY, SLATE.fill, SLATE.light, 3);
  shadow(170, 50, 36, 54, 5);
  block(170, 50, 36, 54, SLATE, {depth: 3});
  block(174, 54, 28, 26, STEEL);
  rect(176, 56, 24, 22, '#0d0a2a');
  block(180, 84, 16, 4, {...SLATE, fill: INK});
  for (const y of [91, 95]) for (let x = 176; x < 201; x += 5) rect(x, y, 3, 2, STEEL.shade);
  block(181, 45, 14, 7, BRASS);
}

// The wire tray for waiting bills and the bin for repeats.
function paintReceptacles({rect, block, shadow, dither}) {
  dither(TRAY.left - 4, TRAY.floor + 4, 84, 3, SHADOW, 8);
  block(TRAY.left - 5, TRAY.floor - 1, 85, 6, WOOD, {depth: 2});
  for (const x of [TRAY.left - 5, TRAY.left + 77]) block(x, TRAY.floor - 14, 4, 16, BRASS);
  shadow(BIN.x - 14, BIN.y - 14, 28, 24, 4);
  block(BIN.x - 14, BIN.y - 13, 28, 22, STEEL, {depth: 2});
  block(BIN.x - 17, BIN.y - 17, 34, 5, STEEL);
  for (let x = BIN.x - 8; x <= BIN.x + 8; x += 5) rect(x, BIN.y - 9, 2, 15, STEEL.shade);
}

function paintBeltFrame({rect, block, shadow, dither, brushed}) {
  for (let x = 14; x < BELT_END; x += 62) {
    dither(x + 5, BELT + 16, 4, 28, SHADOW, 8);
    block(x, BELT + 14, 7, 30, STEEL);
    block(x - 3, BELT + 41, 13, 6, SLATE);
  }
  shadow(-2, BELT - 1, BELT_END, 16, 5);
  rect(0, BELT - 1, BELT_END + 1, 18, INK);
  brushed(0, BELT, BELT_END, 4, STEEL, 61);
  rect(0, BELT, BELT_END, 1, STEEL.glint);
  rect(0, BELT + 4, BELT_END, 10, SLATE.shade);
  brushed(0, BELT + 14, BELT_END, 2, STEEL, 67);
}

export function paintDepot(g) {
  paintWall(g);
  paintFloor(g);
  paintLockers(g);
  paintCabinet(g);
  paintReceptacles(g);
  paintPrinter(g);
  paintBeltFrame(g);
  g.lantern(65, 50, 38);
  g.light(65, 62, 66, 74);
}

/**
 * The van from the canal painting, seen from its side with the load door open.
 * `dx` moves it along the floor and `bounce` settles it on its springs.
 */
export function paintVan({rect, block, shadow, disc, dither, polygon, line}, dx = 0, bounce = 0) {
  const x = BELT_END + 1 + dx;
  const y = 98 + bounce;
  dither(x + 2, 188, 92, 5, SHADOW, 9);
  // Body: a tall load space and a sloping cab.
  const outline = [
    [x, y + 4],
    [x + 4, y],
    [x + 58, y],
    [x + 70, y + 10],
    [x + 82, y + 34],
    [x + 92, y + 40],
    [x + 93, y + 76],
    [x, y + 76],
  ];
  polygon(
    outline.map(([px, py]) => [px - 1, py - 1]),
    INK,
  );
  polygon(
    outline.map(([px, py]) => [px + 1, py + 1]),
    INK,
  );
  polygon(outline, IVORY.light);
  rect(x + 3, y + 1, 54, 2, IVORY.glint);
  rect(x + 1, y + 60, 91, 14, IVORY.fill);
  dither(x + 1, y + 66, 91, 8, IVORY.shade, 9);
  rect(x + 1, y + 74, 91, 2, IVORY.deep);
  // Windscreen and cab window, with the sunset in the glass.
  polygon(
    [
      [x + 65, y + 12],
      [x + 71, y + 14],
      [x + 80, y + 34],
      [x + 65, y + 34],
    ],
    '#2d1651',
  );
  line(x + 68, y + 16, x + 76, y + 32, '#ae456b', 2);
  rect(x + 66, y + 32, 14, 2, CORAL);
  line(x + 62, y + 8, x + 62, y + 73, IVORY.shade);
  rect(x + 66, y + 39, 6, 2, IVORY.deep);
  rect(x + 89, y + 46, 3, 7, GLOW);
  rect(x + 87, y + 56, 5, 3, ORANGE);
  rect(x, y + 56, 3, 8, RED.light);
  // The load door, slid back: parcels stand on the floor inside.
  rect(x + 3, y + 9, 52, 40, INK);
  rect(x + 4, y + 10, 50, 38, '#24133f');
  dither(x + 4, y + 10, 50, 12, INK, 8);
  for (let rib = x + 10; rib < x + 52; rib += 11) rect(rib, y + 10, 1, 38, '#3a2258');
  rect(x + 3, y + 48, 52, 3, STEEL.light);
  rect(x + 4, y + 52, 50, 1, IVORY.shade);
  // The orange cube on the cab door, as on the bridge.
  const cube = (cx, cy) => {
    for (const [a, b] of [
      [
        [0, -6],
        [6, -3],
      ],
      [
        [6, -3],
        [6, 4],
      ],
      [
        [6, 4],
        [0, 7],
      ],
      [
        [0, 7],
        [-6, 4],
      ],
      [
        [-6, 4],
        [-6, -3],
      ],
      [
        [-6, -3],
        [0, -6],
      ],
      [
        [-6, -3],
        [0, 0],
      ],
      [
        [0, 0],
        [6, -3],
      ],
      [
        [0, 0],
        [0, 7],
      ],
    ])
      line(cx + a[0], cy + a[1], cx + b[0], cy + b[1], ORANGE);
  };
  cube(x + 74, y + 54);
  for (const wheel of [x + 17, x + 73]) {
    disc(wheel, y + 77, 12, INK);
    disc(wheel, 178, 10, SLATE.deep);
    disc(wheel, 178, 9, INK);
    disc(wheel, 178, 5, STEEL.fill);
    disc(wheel - 1, 177, 2, STEEL.glint);
    disc(wheel, 178, 1, STEEL.deep);
  }
}

/** The loading ramp from the belt into the van. */
export function paintRamp({rect}) {
  rect(BELT_END - 2, BELT - 1, 10, 3, INK);
  rect(BELT_END - 2, BELT, 10, 1, STEEL.glint);
}

export function paintRollers({rect, disc}, travel) {
  for (let x = -22 + (travel % 22); x < BELT_END - 2; x += 22)
    if (x >= 0) rect(x, BELT + 1, 2, 3, SLATE.fill);
  for (let x = 9; x < BELT_END - 4; x += 20) {
    disc(x, BELT + 9, 4, STEEL.shade);
    disc(x - 1, BELT + 8, 2, STEEL.light);
    rect(
      x + Math.round(2 * Math.cos(travel / 4)),
      BELT + 9 + Math.round(2 * Math.sin(travel / 4)),
      1,
      1,
      INK,
    );
  }
}

// 3 x 5 digits, one string of rows each.
const DIGITS = [
  '111101101101111',
  '010110010010111',
  '111001111100111',
  '111001111001111',
  '101101111001001',
  '111100111001111',
  '111100111101111',
  '111001001001001',
  '111101111101111',
  '111101111001111',
];

// The parcel's number, centred on `x`, in cells of `size` sheet pixels.
function paintNumber({rect}, x, top, id, size) {
  const digits = String(id % 100);
  let cursor = Math.round(x - (digits.length * 4 - 1) * (size / 2));
  for (const digit of digits) {
    for (let cell = 0; cell < 15; cell++) {
      if (DIGITS[digit][cell] === '1')
        rect(cursor + (cell % 3) * size, top + Math.floor(cell / 3) * size, size, size, INK);
    }
    cursor += 4 * size;
  }
}

/** A numbered parcel whose base is centred on (x, y). */
export function paintParcel(g, x, y, id) {
  const left = Math.round(x - PARCEL.w / 2);
  const top = Math.round(y - PARCEL.h);
  g.block(left, top, PARCEL.w, PARCEL.h, {fill: '#c9824f', light: '#f0b070', shade: '#8a4f36'});
  g.rect(left + 1, top + 1, PARCEL.w - 2, 2, LAMP);
  paintNumber(g, x, top + 4, id, 2);
}

/** The billing event for a parcel: a small slip with the same number. */
export function paintSlip(g, x, y, id) {
  const left = Math.round(x - SLIP.w / 2);
  const top = Math.round(y - SLIP.h);
  g.block(left, top, SLIP.w, SLIP.h, {fill: WHITE, light: '#fff', shade: IVORY.shade});
  g.rect(left + 1, top + 1, SLIP.w - 2, 3, CORAL);
  paintNumber(g, x, top + 6, id, 1);
}
