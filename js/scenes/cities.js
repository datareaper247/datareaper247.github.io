// The two places the day job happened: Utrecht at dusk and Bengaluru in the rain.
import {paintLamps, paintRipples} from './effects.js';

const UTRECHT_LAMPS = [
  [274, 210, 22],
  [521, 323, 8],
  [129, 309, 9],
];
const BENGALURU_LAMPS = [
  [595, 438, 9],
  [340, 335, 15],
  [722, 291, 11],
  [562, 253, 7],
];

export function utrecht(pen, image, width, height) {
  return t => {
    paintRipples(pen, image, t, {x: 0, y: 455, width: 30, depth: height - 455, sway: 3.8});
    paintRipples(pen, image, t, {x: 230, y: 479, width: 322, depth: height - 479, sway: 3.2});
    paintLamps(pen, image, t, UTRECHT_LAMPS);
  };
}

// Slanting rain against the train.
function paintRain(pen, t) {
  for (let i = 1; i <= 70; i++) {
    const fall = (t * (0.82 + (i % 11) * 0.047) + i * 0.38196) % 1;
    const x = Math.round(((i * 637.7) % 800) - fall * 74);
    const y = Math.round(fall * 518);
    pen.fillStyle = i % 3 ? '#d7eaff36' : '#aedfff51';
    pen.fillRect(x, y, 1, 6);
    pen.fillRect(x - 1, y + 6, 1, (i % 6) + 2);
  }
}

// Small rings expand on the wet road.
function paintSplashes(pen, t) {
  for (let i = 0; i < 17; i++) {
    const age = (t * 1.25 + i * 0.61) % 1;
    const x = Math.round((i * 139) % 720);
    const y = Math.round(474 + ((i * 17) % 49));
    pen.fillStyle = `rgba(201,225,249,${0.6 * (1 - age)})`;
    pen.fillRect(x - Math.round(age * 13), y, Math.round(age * 7) + 3, 2);
    pen.fillRect(x + Math.round(age * 7), y, Math.round(age * 6) + 2, 2);
  }
}

export function bengaluru(pen, image) {
  return t => {
    paintLamps(pen, image, t, BENGALURU_LAMPS);
    paintRain(pen, t);
    paintSplashes(pen, t);
  };
}
