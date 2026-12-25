// The bench: four sensors send a signal along their wires, through an Arduino,
// a chip and a Raspberry Pi, to a dashboard that plots it.
import {bindActions, createStatus} from '../exhibit.js';
import {isStill} from '../motion.js';
import {paintCircuit} from './circuit-art.js';
import {COLORS, PINS, ROWS, SCREEN, TO_CHIP, TO_PI, TO_SCREEN, WIRES} from './circuit-layout.js';
import {backdrop, mountDrawing, INK, LAMP, LEAF} from './pixels.js';
import {reading} from './signals.js';

const SENSORS = [
  {key: 'ph', name: 'pH'},
  {key: 'temperature', name: 'temperature'},
  {key: 'nutrients', name: 'nutrient'},
  {key: 'water', name: 'water level'},
].map(sensor => ({...sensor, color: COLORS[sensor.key][1]}));

// The boards keep their names on every screen. The buttons already name the
// sensors, so those labels give way on phones.
const LABELS = [
  ['pH', 34, ROWS.ph + 20, true],
  ['Temperature', 34, ROWS.temperature + 21, true],
  ['Nutrients', 30, ROWS.nutrients + 23, true],
  ['Water level', 34, ROWS.water + 23, true],
  ['Arduino', 134, 8],
  ['IC', 137, 158],
  ['Raspberry Pi', 215, 45],
].map(([text, x, y, wide]) => ({text, x, y, wide}));

const PULSE_SPEED = 130; // sheet pixels a second
const SAMPLE_RATE = 18; // readings a second, one column of the screen each
const COLUMNS = SCREEN.w - 4;
const SHOW_SECONDS = 9;

// A route is a polyline with breaks where a signal passes inside a component.
function route(sensor) {
  const y = ROWS[sensor.key];
  const lead = [
    [46, y - 1],
    [63, y - 1],
    [80, y],
  ];
  const parts = [[...lead, ...WIRES[sensor.key].slice(1)], TO_CHIP, TO_PI, TO_SCREEN];
  const segments = [];
  let length = 0;
  parts.forEach((part, index) => {
    const points = index ? [segments.at(-1).to, ...part] : part;
    for (let i = 1; i < points.length; i++) {
      const [from, to] = [points[i - 1], points[i]];
      const size = Math.hypot(to[0] - from[0], to[1] - from[1]);
      segments.push({from, to, start: length, size, hidden: index > 0 && i === 1});
      length += size;
    }
  });
  return {
    length,
    at(distance) {
      const segment = segments.find(s => distance >= s.start && distance <= s.start + s.size);
      if (!segment || segment.hidden) return null;
      const u = segment.size ? (distance - segment.start) / segment.size : 0;
      return [0, 1].map(axis => segment.from[axis] + (segment.to[axis] - segment.from[axis]) * u);
    },
  };
}

// A small square of the wire's colour, so button and wire are read together.
function addChip(button, color) {
  const chip = document.createElement('span');
  chip.setAttribute('aria-hidden', 'true');
  Object.assign(chip.style, {width: '10px', height: '10px', flex: 'none', marginTop: '-3px'});
  Object.assign(chip.style, {background: color, border: `1px solid ${INK}`});
  button.prepend(chip);
}

export function circuit(view) {
  const exhibit = view.closest('.exhibit');
  if (!exhibit) return;
  const say = createStatus(exhibit);
  const bench = backdrop(paintCircuit);
  const routes = Object.fromEntries(SENSORS.map(sensor => [sensor.key, route(sensor)]));

  let pulses = [];
  let clock = 0;
  let ambientIn = 0;
  let nextAmbient = 0;
  let chosen = null; // the sensor the visitor pressed, while its signal shows
  let since = 0; // seconds its reading has been on the screen
  let plotting = 'idle';
  let samples = 0;
  let owed = 0;
  let composed = false; // a still picture made for someone who sees no motion
  const trail = [];

  function sample() {
    samples++;
    since += 1 / SAMPLE_RATE;
    trail.push({
      value: reading(plotting, plotting === 'idle' ? samples / SAMPLE_RATE : since),
      kind: plotting,
    });
    if (trail.length > COLUMNS) trail.shift();
  }

  // Fills the screen with a whole reading, for a picture that will not move.
  function compose(kind) {
    composed = true;
    plotting = kind;
    since = 0;
    trail.length = 0;
    for (let i = 0; i < COLUMNS; i++) sample();
    pulses = [];
  }

  const buttons = {};

  function choose(sensor) {
    chosen = sensor;
    for (const {key} of SENSORS) buttons[key]?.setAttribute('aria-pressed', String(key === sensor?.key));
  }

  function press(sensor) {
    choose(sensor);
    since = 0;
    if (isStill()) {
      compose(sensor.key);
      say(`The ${sensor.name} signal reaches the screen.`, true);
    } else {
      plotting = 'idle';
      pulses = [{sensor, distance: 0, bright: true}];
      say(`The ${sensor.name} signal travels to the screen.`, true);
    }
    drawing?.redraw();
  }

  function step(dt) {
    composed = false;
    clock += dt;
    ambientIn -= dt;
    if (ambientIn <= 0 && !chosen) {
      pulses.push({sensor: SENSORS[nextAmbient++ % SENSORS.length], distance: 0, bright: false});
      ambientIn = 0.9;
    }
    const travelling = [];
    for (const pulse of pulses) {
      const {length} = routes[pulse.sensor.key];
      pulse.distance += dt * PULSE_SPEED * (pulse.bright ? 1.2 : 1);
      if (pulse.bright && pulse.distance >= length && plotting !== pulse.sensor.key) {
        plotting = pulse.sensor.key;
        since = 0;
      }
      if (pulse.distance < length + 14) travelling.push(pulse);
    }
    pulses = travelling;
    if (chosen && plotting === chosen.key && since > SHOW_SECONDS) {
      choose(null);
      plotting = 'idle';
    }
    for (owed += dt * SAMPLE_RATE; owed >= 1; owed--) sample();
  }

  function paintChosen({ctx, rect, glow, pool}) {
    const y = ROWS[chosen.key];
    const pin = PINS[chosen.key];
    pool(30, y, 36, 24, {rgb: hexToRgb(chosen.color), alpha: 0.45});
    ctx.drawImage(bench, 4, y - 11, 58, 23, 4, y - 11, 58, 23);
    glow(105, pin, 9, hexToRgb(chosen.color), 0.7);
    rect(104, pin - 1, 3, 3, chosen.color);
    // In a composed still the whole route stays lit instead of a moving pulse.
    if (!composed) return;
    const path = routes[chosen.key];
    for (let d = 0; d < path.length; d += 1) {
      const point = path.at(d);
      if (point) rect(point[0] - 1, point[1] - 1, 2, 2, chosen.color);
    }
  }

  function paintPulse({rect, glow}, {sensor, distance, bright}) {
    const path = routes[sensor.key];
    for (let k = bright ? 14 : 6; k >= 0; k--) {
      const point = path.at(distance - k * 1.6);
      if (!point) continue;
      const [x, y] = point;
      const fade = `rgba(${hexToRgb(sensor.color)},${1 - k / 16})`;
      if (bright) {
        rect(x - 1, y - 1, 3, 3, fade);
        if (k) continue;
        glow(x, y, 9, hexToRgb(sensor.color), 0.6);
        rect(x - 2, y - 2, 5, 5, sensor.color);
        rect(x - 1, y - 1, 2, 2, '#fff');
      } else {
        rect(x - 1, y - 1, 2, 2, k ? fade : '#fff4d0');
      }
    }
  }

  function paintScreen({rect, glow}) {
    const {x, y, w, h} = SCREEN;
    const middle = y + h / 2;
    let previous = null;
    trail.forEach(({value, kind}, i) => {
      const sensor = SENSORS.find(s => s.key === kind);
      const color = sensor?.color ?? LEAF.glint;
      const column = x + 2 + i;
      const level = Math.round(middle - value * (h / 2 - 4));
      const from = previous ?? level;
      rect(column, level, 1, y + h - level, `rgba(${hexToRgb(color)},.14)`);
      rect(column, Math.min(from, level), 1, Math.abs(from - level) + 2, color);
      previous = level;
    });
    rect(x + 2 + trail.length - 2, previous - 1, 3, 3, '#fff');
    glow(x + w / 2, y + h + 8, 30, '120,190,255', 0.06);
  }

  // Board lights and the wisp of smoke from the iron.
  function paintLife({rect}, t) {
    rect(147, 49, 3, 2, Math.sin(t * 6) > 0 ? LAMP : '#7a5a20');
    rect(147, 53, 3, 2, LEAF.glint);
    rect(182, 74, 3, 2, '#ff5c4a');
    rect(182, 78, 3, 2, Math.sin(t * 9) * Math.sin(t * 3.7) > 0 ? '#a0ffb8' : '#1b6a46');
    for (let i = 0; i < 22; i++) {
      const u = (i / 22 + t * 0.2) % 1;
      const x = 251 + Math.sin(u * 9 - t * 1.6) * (1 + u * 6) - u * 3;
      rect(x, 32 - u * 30, u < 0.6 ? 2 : 3, 2, `rgba(214,206,255,${0.6 * (1 - u)})`);
    }
  }

  function paint(g) {
    g.ctx.drawImage(bench, 0, 0);
    if (chosen) paintChosen(g);
    for (const pulse of pulses) paintPulse(g, pulse);
    paintScreen(g);
    paintLife(g, clock);
  }

  Object.assign(buttons, bindActions(exhibit, Object.fromEntries(SENSORS.map(s => [s.key, () => press(s)]))));
  for (const sensor of SENSORS) {
    const button = buttons[sensor.key];
    if (!button) continue;
    addChip(button, sensor.color);
    button.setAttribute('aria-pressed', 'false');
  }
  if (isStill()) compose('temperature');
  else for (let i = 0; i < COLUMNS; i++) sample();
  const drawing = mountDrawing(view, {paint, step, labels: () => LABELS});
  say('Press a sensor to send a signal.');
}

const hexToRgb = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join();
