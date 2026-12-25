// The boards on the bench, the chip and everything that wires them together.
import {ROWS, PINS, HEADER_X, WIRES, TO_CHIP, TO_PI, TO_SCREEN, COLORS} from './circuit-layout.js';
import {INK, BRASS, ENAMEL, IVORY, LEAF, RED, SLATE, STEEL, TEAL, noise} from './pixels.js';

// The boards the probes plug into: screw terminals, and for the pH and
// conductivity probes the signal conditioning they need before an analogue pin.
export function paintInterfaces(g) {
  const {rect, block, shadow, knob, cable} = g;
  // Power and ground run past every board to the Arduino's 5V and GND pins.
  cable(
    [
      [HEADER_X, 42],
      [89, 42],
      [87, 46],
      [87, 176],
      [80, 172],
    ],
    RED.shade,
    RED.light,
    1,
  );
  for (const y of [ROWS.temperature, ROWS.nutrients])
    cable(
      [
        [80, y - 6],
        [87, y - 6],
      ],
      RED.shade,
      RED.light,
      1,
    );
  cable(
    [
      [80, ROWS.ph - 4],
      [89, ROWS.ph - 4],
      [89, 42],
    ],
    RED.shade,
    RED.light,
    1,
  );
  cable(
    [
      [HEADER_X, 48],
      [86, 48],
      [84, 52],
      [84, 182],
      [80, 184],
    ],
    SLATE.fill,
    SLATE.light,
    1,
  );
  for (const [key, y] of Object.entries(ROWS)) {
    cable(
      [
        [80, y + 6],
        [84, y + 6],
      ],
      SLATE.fill,
      SLATE.light,
      1,
    );
    const conditioned = key === 'ph' || key === 'nutrients';
    shadow(63, y - 9, 18, 19, 4);
    block(63, y - 9, 18, 19, conditioned ? ENAMEL : LEAF, {depth: 2});
    for (const dy of [-1, 6]) {
      block(74, y + dy - 3, 7, 7, STEEL);
      rect(76, y + dy, 3, 1, STEEL.deep);
    }
    rect(65, y - 7, 2, 2, BRASS.light);
    rect(65, y + 6, 2, 2, BRASS.light);
    if (conditioned) {
      block(66, y - 4, 7, 8, SLATE);
      rect(67, y - 2, 4, 1, STEEL.light);
    } else if (key === 'temperature') {
      // The thermistor's other half of a voltage divider.
      rect(69, y - 6, 1, 13, STEEL.light);
      block(67, y - 3, 5, 8, {...IVORY, fill: '#e0b070', shade: '#a87048'});
      rect(68, y - 1, 3, 1, RED.fill);
      rect(68, y + 1, 3, 1, INK);
    }
  }
  // The gold collar where the coaxial lead screws on.
  knob(62, ROWS.ph, 5, BRASS);
  rect(57, ROWS.ph - 2, 3, 5, BRASS.shade);
}

export function paintJumpers({cable, block, rect}) {
  for (const [key, points] of Object.entries(WIRES)) {
    cable(points, ...COLORS[key], 2);
    // The plug on the header pin, in the sensor's own colour.
    const pin = PINS[key];
    block(HEADER_X - 6, pin - 3, 6, 7, SLATE);
    rect(HEADER_X - 4, pin - 1, 3, 3, COLORS[key][0]);
    rect(HEADER_X - 4, pin - 1, 2, 1, COLORS[key][1]);
  }
  block(HEADER_X - 6, 45, 6, 7, SLATE);
  block(HEADER_X - 6, 39, 6, 6, SLATE);
  rect(HEADER_X - 4, 41, 3, 2, RED.light);
}

// An Uno turned a quarter: USB and power jack on the top edge, the power and
// analogue header down the left, the digital header down the right.
export function paintArduino(g) {
  const {rect, block, shadow, knob, disc} = g;
  shadow(104, 26, 56, 75, 6);
  block(104, 26, 56, 75, TEAL, {depth: 3});
  for (const [x, y] of [
    [110, 31],
    [155, 36],
    [112, 96],
    [146, 96],
  ]) {
    disc(x, y, 2, BRASS.light);
    disc(x, y, 1, INK);
  }
  // Silkscreen.
  for (let y = 41; y < 92; y += 3) rect(115, y, noise(y) < 0.5 ? 4 : 2, 1, TEAL.glint);
  // Headers: black strips with gold sockets.
  block(HEADER_X - 2, 39, 7, 17, SLATE);
  block(HEADER_X - 2, 55, 7, 38, SLATE);
  for (const y of [42, 48, 58, 68, 78, 88]) {
    rect(HEADER_X, y - 1, 3, 3, BRASS.shade);
    rect(HEADER_X, y - 1, 2, 2, BRASS.glint);
  }
  block(153, 40, 6, 58, SLATE);
  for (let y = 43; y < 96; y += 4) rect(155, y, 2, 2, BRASS.light);
  // Power jack, left of the top edge, and the USB socket to its right.
  shadow(109, 16, 15, 20, 4);
  block(109, 16, 15, 20, SLATE, {depth: 3});
  rect(113, 16, 7, 4, '#05030f');
  rect(116, 17, 1, 2, STEEL.light);
  shadow(133, 14, 19, 20, 4);
  block(133, 14, 19, 20, STEEL, {depth: 3});
  rect(137, 14, 11, 4, '#05030f');
  rect(139, 22, 7, 1, STEEL.shade);
  rect(139, 27, 7, 1, STEEL.shade);
  // The long DIL microcontroller.
  shadow(130, 53, 13, 40, 4);
  for (let y = 56; y < 90; y += 4) {
    rect(127, y, 19, 2, STEEL.light);
    rect(127, y + 1, 19, 1, STEEL.shade);
  }
  block(130, 53, 13, 40, SLATE);
  disc(136, 54, 2, INK);
  disc(134, 88, 1, SLATE.glint);
  for (let y = 62; y < 80; y += 3) rect(136, y, 1, 2, SLATE.glint);
  // Crystal, capacitors, reset button and regulator.
  block(119, 44, 7, 12, STEEL);
  knob(123, 66, 4, ENAMEL);
  knob(123, 76, 4, ENAMEL);
  block(144, 36, 9, 9, IVORY);
  knob(148, 40, 3, RED);
  block(118, 84, 8, 8, SLATE);
}

// The chip, on its own little board.
export function paintChip(g) {
  const {rect, block, shadow, disc} = g;
  shadow(121, 122, 33, 24, 5);
  block(121, 122, 33, 24, ENAMEL, {depth: 2});
  for (let i = 0; i < 5; i++) {
    for (const y of [125, 139]) {
      rect(126 + i * 5, y, 3, 4, STEEL.light);
      rect(126 + i * 5, y + 3, 3, 1, STEEL.shade);
    }
  }
  block(124, 128, 27, 12, SLATE);
  disc(128, 136, 1, SLATE.glint);
  rect(132, 132, 12, 1, SLATE.glint);
  rect(132, 135, 8, 1, SLATE.light);
  for (const x of [124, 148]) rect(x, 143, 3, 1, TEAL.glint);
}

// A Raspberry Pi: 40-pin header along the top, sockets on the right.
export function paintPi(g) {
  const {rect, block, shadow, disc, brushed, knob} = g;
  shadow(178, 61, 62, 57, 6);
  block(178, 61, 62, 57, LEAF, {depth: 3});
  for (const [x, y] of [
    [182, 65],
    [227, 65],
    [182, 113],
    [227, 113],
  ]) {
    disc(x, y, 3, BRASS.light);
    disc(x, y, 1, INK);
  }
  for (let y = 80; y < 112; y += 3) rect(182, y, noise(y + 3) < 0.5 ? 6 : 3, 1, LEAF.glint);
  block(186, 62, 37, 9, SLATE);
  for (let i = 0; i < 12; i++) {
    for (const y of [64, 67]) {
      rect(188 + i * 3, y, 2, 2, BRASS.light);
      rect(188 + i * 3, y, 1, 1, BRASS.glint);
    }
  }
  // Processor under a metal lid, memory beside it.
  shadow(193, 78, 19, 19, 3);
  block(193, 78, 19, 19, STEEL);
  brushed(196, 81, 13, 13, STEEL, 33);
  rect(196, 81, 13, 1, STEEL.glint);
  block(215, 83, 10, 13, SLATE);
  knob(188, 102, 3, STEEL);
  block(208, 101, 8, 8, SLATE);
  // Ethernet and two USB stacks, standing proud of the right edge.
  for (const [y, tall, blue] of [
    [66, 16, false],
    [84, 15, true],
    [101, 14, false],
  ]) {
    shadow(227, y, 18, tall, 4);
    block(227, y, 18, tall, STEEL, {depth: 2});
    rect(240, y + 2, 4, tall - 4, '#05030f');
    rect(241, y + 3, 2, tall - 6, blue ? ENAMEL.fill : SLATE.fill);
    rect(230, y + 4, 7, 1, STEEL.shade);
    rect(230, y + tall - 5, 7, 1, STEEL.shade);
  }
  // Power and video sockets on the bottom edge.
  block(183, 114, 11, 7, STEEL);
  block(196, 114, 9, 7, STEEL);
}

// The HDMI cable to the screen and the power lead to the Pi.
export function paintCables({cable, block}) {
  cable(TO_SCREEN, SLATE.fill, SLATE.light, 3);
  block(196, 119, 9, 7, SLATE);
  cable(
    [
      [188, 121],
      [188, 128],
      [178, 138],
      [176, 150],
      [176, 220],
    ],
    SLATE.fill,
    SLATE.light,
    2,
  );
  block(184, 119, 9, 6, SLATE);
}

// The signal wires between the boards.
export function paintLinks({cable, block, rect}) {
  cable(TO_CHIP, TEAL.fill, TEAL.glint, 1);
  cable(TO_PI, IVORY.shade, IVORY.light, 1);
  for (const [x, y] of [TO_CHIP[0], TO_CHIP.at(-1), TO_PI[0], TO_PI.at(-1)]) {
    block(x - 2, y - 2, 5, 5, SLATE);
    rect(x, y, 1, 1, BRASS.light);
  }
}
