// The home lab desk: warm coffee, a terminal cursor, a quietly busy server and
// a desk lamp that can be switched off.
import {bindActions, createStatus} from '../exhibit.js';
import {paintLamps} from './effects.js';

// workbench.webp is the 924 x 924 desk drawing widened into a 31:22 room.
// Everything below is measured on the drawing, then moved to where it stands.
const DRAWING = {x: 158, y: -22};
const LAMPS = [
  [859, 431, 7],
  [879, 429, 6],
  [615, 245, 8],
  [155, 442, 22],
  [238, 437, 10],
];
const DESK_LAMPS = LAMPS.slice(3);
/** What still shines with the lamp off: the window, the screen and the LEDs. */
const SHINING = [
  [
    [383, 0],
    [1080, 0],
    [1080, 350],
    [860, 350],
    [860, 290],
    [383, 290],
  ],
  [
    [385, 322],
    [846, 304],
    [846, 496],
    [385, 532],
  ],
  [
    [1000, 396],
    [1043, 396],
    [1043, 494],
    [1000, 494],
  ],
  [
    [882, 455],
    [918, 463],
    [918, 512],
    [882, 500],
  ],
  [
    [1022, 520],
    [1056, 520],
    [1056, 556],
    [1022, 556],
  ],
];

let lit = true;

export function lampSwitch(element, redraw) {
  const exhibit = element.closest('.exhibit');
  if (!exhibit) return;
  const say = createStatus(exhibit);
  const buttons = bindActions(exhibit, {
    light() {
      lit = !lit;
      buttons.light.textContent = lit ? 'Lamp off' : 'Lamp on';
      say(`Late evening, lamp ${lit ? 'on' : 'off'}.`, true);
      redraw();
    },
  });
  if (buttons.light) say('Late evening, lamp on.');
}

// The room by the light of the window alone.
function paintDark(pen, image) {
  pen.save();
  pen.drawImage(image, 0, 0);
  // The bulb goes out first, then everything dims and cools.
  pen.fillStyle = '#3a1c48';
  pen.beginPath();
  pen.ellipse(310, 413, 62, 21, -0.33, 0, 2 * Math.PI);
  pen.fill();
  pen.globalCompositeOperation = 'multiply';
  pen.fillStyle = 'rgb(92,92,150)';
  pen.fillRect(0, 0, image.naturalWidth, image.naturalHeight);
  pen.globalCompositeOperation = 'source-over';
  pen.beginPath();
  for (const points of SHINING) {
    points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.closePath();
  }
  pen.clip();
  pen.drawImage(image, 0, 0);
  pen.restore();
}

function paintSteam(pen, t) {
  for (let i = 0; i < 34; i++) {
    const age = (i / 34 + t * 0.46) % 1;
    const x = Math.round(234 + 8 * Math.sin(age * 8 - t * 2) + 4 * Math.sin(t * 3 + age * 10));
    pen.fillStyle = `rgba(255,230,202,${0.45 * (1 - age)})`;
    pen.fillRect(x, Math.round(610 - 88 * age), 5, 4);
  }
}

function paintScreens(pen, t) {
  if (t % 1.4 < 0.8) {
    pen.fillStyle = '#f8b5a0';
    pen.fillRect(569, 500, 11, 5);
  }
  for (let i = 0; i < 3; i++) {
    pen.fillStyle = Math.sin(t * 3.7 + i * 2) > 0.15 ? '#b4fff5' : '#00444699';
    pen.fillRect(845 + i * 9, 430 - i, 6, 6);
  }
}

export function workbench(pen, image) {
  const lamps = LAMPS.map(([x, y, r]) => [x + DRAWING.x, y + DRAWING.y, r]);
  const others = lamps.filter((_, i) => i < LAMPS.length - DESK_LAMPS.length);
  return t => {
    if (!lit) paintDark(pen, image);
    paintLamps(pen, image, t, lit ? lamps : others);
    pen.save();
    pen.translate(DRAWING.x, DRAWING.y);
    paintSteam(pen, t);
    paintScreens(pen, t);
    pen.restore();
  };
}
