// Where everything on the bench stands: the sensors' rows, the pins and the
// routes of the wires, shared by the painting and the signals.

/** Where the dashboard screen sits on the sheet. */
export const SCREEN = {x: 184, y: 157, w: 108, h: 42};

/** Each sensor's row on the bench and the analogue pin its wire ends on. */
export const ROWS = {ph: 24, temperature: 74, nutrients: 126, water: 178};

export const PINS = {ph: 58, temperature: 68, nutrients: 78, water: 88};

export const HEADER_X = 108;

/** The jumper wire from each interface board to its header pin. */
export const WIRES = {
  ph: [
    [80, 24],
    [98, 24],
    [100, 28],
    [100, 56],
    [102, 58],
    [HEADER_X, 58],
  ],
  temperature: [
    [80, 74],
    [89, 74],
    [95, 68],
    [HEADER_X, 68],
  ],
  nutrients: [
    [80, 126],
    [89, 126],
    [93, 122],
    [93, 82],
    [97, 78],
    [HEADER_X, 78],
  ],
  water: [
    [80, 178],
    [95, 178],
    [100, 173],
    [100, 91],
    [103, 88],
    [HEADER_X, 88],
  ],
};

/** From the Arduino's transmit pin to the chip, and from the chip to the Pi. */
export const TO_CHIP = [
  [157, 95],
  [166, 95],
  [166, 107],
  [137, 107],
  [137, 123],
];

export const TO_PI = [
  [154, 134],
  [172, 134],
  [172, 54],
  [197, 54],
  [197, 65],
];

/** The video cable from the Pi to the screen. */
export const TO_SCREEN = [
  [200, 120],
  [200, 130],
  [206, 136],
  [232, 140],
  [238, 146],
  [238, 151],
];

export const COLORS = {
  ph: ['#c46ae8', '#f0c4ff'],
  temperature: ['#e8663c', '#ffb48c'],
  nutrients: ['#dca52c', '#ffe58c'],
  water: ['#2fbcd0', '#b4f8ff'],
};
