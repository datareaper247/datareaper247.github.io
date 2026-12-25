// The observatory: particles leave a source one at a time, pass the slits as a
// wave and each lands in one spot on the screen. Together they draw fringes.
import {bindActions, createStatus} from '../exhibit.js';
import {isStill} from '../motion.js';
import {HALF_HEIGHT as HALF, landing} from './interference.js';
import {backdrop, createCanvas, mountDrawing} from './pixels.js';
import {CENTRE, SCREEN, paintBarrier, paintLab} from './slits-art.js';

const ROWS = 2 * HALF;
const TOTAL = 4200; // particles in a full run
const STILL_TOTAL = 2800; // particles on the screen in a composed still
const PREVIEW = 1400; // enough real landings to compare the patterns immediately
// Rows between wavefronts: wavelength = fringe x slit separation / distance.
const WAVE = 7;
const LABELS = [
  {text: 'Source', x: 32, y: 138},
  {text: 'Screen', x: 244, y: 207},
];

export function slits(view) {
  const exhibit = view.closest('.exhibit');
  if (!exhibit) return;
  const say = createStatus(exhibit);
  const lab = backdrop(paintLab);
  const hits = createCanvas(SCREEN.w, ROWS);
  const hitPen = hits.getContext('2d');
  const counts = new Uint16Array(SCREEN.w * ROWS);
  const tally = new Float64Array(HALF);

  let bothOpen = true;
  let count = 0;
  let age = 0;
  let due = 0;
  let flights = []; // particles slow enough to follow by eye
  let lastSaid = '';
  let phase = 0;

  // Two a second at first, so each arrival can be seen; then much faster.
  const rate = () => 2 * Math.exp(age / 1.9);
  const spot = () => ({y: landing(bothOpen), x: 1 + Math.floor(Math.random() * (SCREEN.w - 2))});

  function land({x, y}) {
    const row = Math.min(ROWS - 1, Math.floor(y + HALF));
    const hitsHere = ++counts[row * SCREEN.w + x];
    hitPen.fillStyle = hitsHere > 2 ? '#fffdf2' : hitsHere > 1 ? '#ffe9a8' : '#ffc45c';
    hitPen.fillRect(x, row, 1, 1);
    tally[row >> 1]++;
    count++;
  }

  function narrate(answer) {
    const formed = count > (bothOpen ? 260 : 160);
    const outcome = bothOpen ? 'The dots form stripes.' : 'The dots form one broad patch.';
    const text = `${bothOpen ? 'Both slits open' : 'One slit open'}. ${formed ? outcome : 'One dot at a time.'}`;
    if ((text !== lastSaid || answer) && say(text, answer)) lastSaid = text;
  }

  // Switching slits shows a fresh sample. Only “Start again” builds from
  // scratch, and a still frame always shows the result without a wait.
  function restart(initialHits, answer) {
    hitPen.fillStyle = '#0d0a26';
    hitPen.fillRect(0, 0, SCREEN.w, ROWS);
    counts.fill(0);
    tally.fill(0);
    count = 0;
    age = 0;
    phase = 0;
    due = 0.2;
    flights = [];
    lastSaid = '';
    const total = isStill() ? STILL_TOTAL : initialHits;
    while (count < total) land(spot());
    narrate(answer);
  }

  function step(dt) {
    age += dt;
    phase = age * 14;
    const perSecond = count < TOTAL ? Math.min(420, rate()) : 0;
    for (due += dt * perSecond; due >= 1; due--) {
      if (perSecond < 7) flights.push({...spot(), t: 0});
      else land(spot());
    }
    for (const flight of flights) {
      flight.t += dt;
      if (flight.t >= 0.85 && !flight.landed) {
        flight.landed = true;
        land(flight);
      }
    }
    flights = flights.filter(flight => flight.t < 1.5);
    narrate(false);
  }

  const slitRows = () => (bothOpen ? [CENTRE - 17, CENTRE + 17] : [CENTRE - 17]);

  // Faint circular wavefronts spreading from (cx, cy) between two columns.
  function paintRipples({rect}, cx, cy, from, to, strength) {
    for (let y = SCREEN.y; y < SCREEN.y + ROWS; y++) {
      for (let x = from; x < to; x++) {
        const distance = Math.hypot(x - cx, y - cy);
        if ((((distance - phase) % WAVE) + WAVE) % WAVE >= 1.2) continue;
        const alpha = strength * Math.max(0, 1 - distance / 150);
        if (alpha > 0.03) rect(x, y, 1, 1, `rgba(143,180,255,${alpha.toFixed(2)})`);
      }
    }
  }

  // A particle leaves the source, then travels on as a wave through every open slit.
  function paintFlight({rect, glow}, {t}) {
    if (t < 0.35) {
      const x = 51 + (48 * t) / 0.35;
      rect(x - 8, CENTRE - 1, 5, 2, 'rgba(255,196,92,.35)');
      glow(x, CENTRE, 6, '255,196,92', 0.6);
      rect(x - 2, CENTRE - 2, 4, 4, '#fff4d0');
    } else if (t < 0.85) {
      const u = (t - 0.35) / 0.5;
      const radius = u * (SCREEN.x - 122);
      for (const cy of slitRows()) {
        for (let a = -1.35; a <= 1.35; a += 2 / Math.max(radius, 2)) {
          const x = 117 + radius * Math.cos(a);
          const y = cy + radius * Math.sin(a);
          if (y > SCREEN.y && y < SCREEN.y + ROWS) rect(x, y, 2, 2, `rgba(255,214,140,${0.75 - 0.35 * u})`);
        }
      }
    }
  }

  // The one spot where the wave turned out to be.
  function paintArrival({rect, glow}, flight) {
    const x = SCREEN.x + flight.x;
    const y = SCREEN.y + Math.floor(flight.y + HALF);
    const k = (flight.t - 0.85) / 0.65;
    glow(x, y, 9, '255,214,140', 0.7 * (1 - k));
    const d = 2 + Math.round(k * 5);
    const color = `rgba(255,244,208,${1 - k})`;
    rect(x - d, y, 2, 1, color);
    rect(x + d - 1, y, 2, 1, color);
    rect(x, y - d, 1, 2, color);
    rect(x, y + d - 1, 1, 2, color);
    rect(x - 1, y - 1, 3, 3, '#fff4d0');
  }

  // Where they landed, as a shape only.
  function paintTally({rect}) {
    const top = Math.max(6, ...tally);
    tally.forEach((value, i) => {
      const length = Math.round((value / top) * 24);
      if (!length) return;
      rect(SCREEN.x + SCREEN.w + 10, SCREEN.y + i * 2, length, 2, '#f47b45');
      rect(SCREEN.x + SCREEN.w + 9 + length, SCREEN.y + i * 2, 1, 2, '#ffd9a3');
    });
  }

  function paint(g) {
    g.ctx.drawImage(lab, 0, 0);
    paintRipples(g, 50, CENTRE, 53, 99, 0.38);
    for (const cy of slitRows()) paintRipples(g, 115, cy, 118, SCREEN.x - 7, 0.45);
    paintBarrier(g, bothOpen);
    if (count < TOTAL && rate() >= 7) g.glow(51, CENTRE, 9, '255,196,92', 0.5);
    for (const flight of flights) paintFlight(g, flight);
    g.ctx.drawImage(hits, SCREEN.x, SCREEN.y);
    for (const flight of flights) if (flight.landed) paintArrival(g, flight);
    paintTally(g);
  }

  const labels = () => [...LABELS, {text: bothOpen ? 'Two slits' : 'One slit', x: 108, y: 207}];
  restart(PREVIEW, false);
  const drawing = mountDrawing(view, {paint, step, labels});
  if (!drawing) return;
  // The fallback still only depicts two slits. The live status describes
  // the current openings and the corresponding pattern.
  view.querySelector('img').alt = 'A particle source faces a barrier and a screen with a tally of hits.';
  const buttons = bindActions(exhibit, {
    toggle() {
      bothOpen = !bothOpen;
      buttons.toggle.textContent = bothOpen ? 'Close one slit' : 'Open both slits';
      restart(PREVIEW, true);
      drawing.redraw();
    },
    restart() {
      restart(0, true);
      drawing.redraw();
    },
  });
}
