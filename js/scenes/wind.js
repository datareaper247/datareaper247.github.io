// The turbines on the far bank of the home page town.
import {TAU, rotorSky} from './effects.js';

// Hub, blade length, starting angle, angular speed, colour, the patch of clear
// sky around the rotor and half the tower's width.
const TURBINES = [
  {x: 435, y: 366, r: 35, a: -1.3, speed: 0.98, ink: '#301936', sky: [399, 328, 464, 393], half: 3},
  {x: 831, y: 391, r: 15, a: -1.59, speed: 1.08, ink: '#a64462', sky: [813, 381, 846, 403], half: 1.5},
  {x: 898, y: 345, r: 41, a: -1.84, speed: 0.83, ink: '#43254b', sky: [863, 301, 940, 371], half: 3.8},
  {x: 959, y: 391, r: 17, a: -1.67, speed: 1.17, ink: '#7c3a59', sky: [941, 376, 978, 405], half: 1.8},
  {x: 1216, y: 383, r: 26, a: -1.22, speed: 1.04, ink: '#502147', sky: [1191, 354, 1236, 406], half: 2.4},
];

// Three tapered, slightly swept blades, rasterised in the skyline's small blocks.
function paintBlades(pen, {x, y, r}, angle) {
  for (let blade = 0; blade < 3; blade++) {
    const direction = angle + (TAU * blade) / 3;
    const dx = Math.cos(direction);
    const dy = Math.sin(direction);
    for (let d = 0; d < r; d += 1.2) {
      const size = Math.max(2, Math.round(r * (0.133 - (0.065 * d) / r)));
      const sweep = (0.045 * d * d) / r;
      pen.fillRect(
        Math.round(x + dx * d - dy * sweep - size / 2),
        Math.round(y + dy * d + dx * sweep - size / 2),
        size,
        size,
      );
    }
  }
}

/** `shade` dims the turbines' inks, for the night painting. */
export function windFarm(image, shade = ink => ink) {
  const turbines = TURBINES.map(turbine => {
    const {x, y, half} = turbine;
    const [left, top, right, bottom] = turbine.sky;
    const tower = [
      [x - half, y],
      [x + half, y],
      [x + half, bottom],
      [x - half, bottom],
    ];
    return {...turbine, erase: rotorSky(image, {left, top, right, bottom}, tower)};
  });
  return (pen, t) => {
    for (const turbine of turbines) {
      const {x, y, r, a, speed, ink, erase} = turbine;
      erase(pen);
      pen.fillStyle = shade(ink);
      // A shared breeze with a little variation from one ridge to the next.
      paintBlades(pen, turbine, a + speed * t + 0.052 * Math.sin(t * 0.71 + x * 0.03));
      const hub = Math.max(4, Math.round(r * 0.19));
      pen.fillRect(x - hub / 2, y - hub / 2, hub, hub);
    }
  };
}
