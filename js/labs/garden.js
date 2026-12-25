// The garden at work: air bubbles rise between the roots, a reading travels down
// each cable in turn to the controller, and the grow light can be switched off.
import {bindActions, createStatus} from '../exhibit.js';
import {isStill} from '../motion.js';
import {COLORS} from './circuit-layout.js';
import {CABLES, LEDS, PLANTS, WATER, paintDark, paintGarden, paintLight} from './garden-art.js';
import {backdrop, mountDrawing, LEAF, WHITE} from './pixels.js';

const READING_SECONDS = 2;

function pointAlong(points, u) {
  const sizes = points.slice(1).map(([x, y], i) => Math.abs(x - points[i][0]) + Math.abs(y - points[i][1]));
  let left = u * sizes.reduce((a, b) => a + b);
  let i = 0;
  while (i < sizes.length - 1 && left > sizes[i]) left -= sizes[i++];
  const part = Math.min(1, left / sizes[i]);
  return [0, 1].map(axis => Math.round(points[i][axis] + (points[i + 1][axis] - points[i][axis]) * part));
}

function paintWater({rect}, t) {
  for (let i = 0; i < 18; i++) {
    const rise = (i * 0.618 + t * (0.2 + 0.03 * (i % 4))) % 1;
    const column = PLANTS[i % 3].x + [-9, 10, 3][Math.floor(i / 3) % 3];
    const x = column + Math.round(2 * Math.sin(i * 3.4 + rise * 8));
    const y = Math.round(WATER.bottom - 2 - rise * (WATER.bottom - WATER.y - 4));
    rect(x, y, 2, 2, 'rgba(143,230,216,.75)');
    rect(x, y, 1, 1, WHITE);
  }
  for (let i = 0; i < 7; i++) {
    const x = WATER.x + ((i * 41 + t * 9) % (WATER.w - 14));
    rect(x, WATER.y, 7 + (i % 3) * 2, 1, WHITE);
  }
}

// A packet of light runs from one probe to the controller, then its LEDs answer.
function paintReading({rect, glow}, t) {
  const progress = (t / READING_SECONDS) % 1;
  const {key, points} = CABLES[Math.floor(t / READING_SECONDS) % CABLES.length];
  if (progress < 0.65) {
    const [x, y] = pointAlong(points, progress / 0.65);
    rect(x - 1, y - 1, 3, 3, COLORS[key][1]);
    rect(x, y, 1, 1, WHITE);
  }
  LEDS.forEach(([x, y], i) => {
    const lit = progress >= 0.65 + i * 0.07;
    rect(x, y, 3, 3, lit ? LEAF.glint : LEAF.deep);
    if (lit) glow(x + 1, y + 1, 5, '160,232,168', 0.5);
  });
}

export function garden(view) {
  const exhibit = view.closest('.exhibit');
  if (!exhibit) return;
  const say = createStatus(exhibit);
  const scenery = backdrop(paintGarden);
  let lit = true;
  let time = 1.7; // the still picture: a reading just received

  const paint = g => {
    g.ctx.drawImage(scenery, 0, 0);
    if (lit) paintLight(g, Math.sin(time * 1.3));
    paintWater(g, time);
    if (!lit) paintDark(g);
    paintReading(g, time);
  };

  const labels = () => [{text: 'Controller', x: 272, y: 192, wide: true}];
  const drawing = mountDrawing(view, {paint, labels, step: dt => (time += dt)});
  const buttons = bindActions(exhibit, {
    light() {
      lit = !lit;
      buttons.light.textContent = lit ? 'Lights off' : 'Lights on';
      say(lit ? 'Grow light on.' : 'Grow light off.', true);
      if (isStill()) time = 1.7;
      drawing?.redraw();
    },
  });
  if (buttons.light) say('Grow light on.');
}
