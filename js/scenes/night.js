// The footer: the town asleep, with one windmill still turning.
import {paintLamps, paintRipples, rotorSky} from './effects.js';

const LAMPS = [
  [877, 336, 5],
  [1016, 339, 14],
  [1234, 352, 12],
  [1462, 299, 10],
  [1718, 317, 15],
  [1153, 118, 4],
  [1478, 453, 9],
];

// Four lattice sails on one shaft, slightly foreshortened to match the mill house.
function windmill(image) {
  const erase = rotorSky(image, {left: 817, top: 246, right: 934, bottom: 364}, [
    [861, 364],
    [865, 323],
    [873, 302],
    [883, 300],
    [896, 310],
    [906, 364],
  ]);
  return (pen, t) => {
    erase(pen);
    pen.save();
    pen.translate(875, 306);
    pen.scale(0.965, 1);
    pen.rotate(-1.09 - 0.54 * t - 0.05 * Math.sin(0.61 * t));
    for (let sail = 0; sail < 4; sail++) {
      pen.fillStyle = '#080720';
      pen.fillRect(-2, -2, 64, 4);
      pen.fillRect(15, -10, 47, 2);
      for (let bar = 15; bar <= 61; bar += 5) pen.fillRect(bar, -9, 1.7, 10);
      pen.fillRect(60, -10, 2, 12);
      pen.fillStyle = '#171337';
      pen.fillRect(18, 1, 42, 1);
      pen.rotate(Math.PI / 2);
    }
    pen.restore();
    pen.fillStyle = '#0a0824';
    pen.fillRect(870, 301, 10, 10);
    pen.fillStyle = '#302049';
    pen.fillRect(873, 303, 4, 4);
  };
}

export function night(pen, image, width, height) {
  const mill = windmill(image);
  return t => {
    mill(pen, t);
    paintRipples(pen, image, t, {x: 0, y: 466, width: 1355, depth: height - 466, sway: 4});
    paintRipples(pen, image, t, {x: 1355, y: 495, width: width - 1355, depth: height - 495, sway: 4});
    paintLamps(pen, image, t, LAMPS);
  };
}
