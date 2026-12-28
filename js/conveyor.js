// The parcel toy: parcels are scanned, loaded and shipped. Each scan sends a
// billing event; break billing and the parcels keep shipping while their events
// wait, and an event that arrives twice bills once.
import {bindActions, createStatus} from './exhibit.js';
import {isStill} from './motion.js';
import {Conveyor} from './conveyor-state.js';
import {
  BELT,
  BIN,
  CHUTE_BIN,
  CHUTE_TRAY,
  HOLD,
  SLIP,
  STATIONS,
  TRAY,
  WIRE,
  paintDepot,
  paintParcel,
  paintRamp,
  paintRollers,
  paintSlip,
  paintVan,
} from './conveyor-art.js';
import {backdrop, mountDrawing, LEAF, ORANGE} from './labs/pixels.js';

const RIDE_SECONDS = 2.4;
const SCAN_SHARE = 0.3; // of the ride, when the parcel reaches the scanner
const REPEAT_DELAY = 0.45;
const SLIP_SECONDS = 0.9;
const DROP_SECONDS = 0.8;
const AWAY_SECONDS = 2.6; // the van leaves, and another backs in

const ease = u => u * u * (3 - 2 * u);
const between = (from, to, u) => from + (to - from) * u;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// A point `u` of the way along a polyline, measured by length.
function along(points, u) {
  const sizes = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = u * sizes.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < sizes.length - 1 && left > sizes[i]) left -= sizes[i++];
  const part = sizes[i] ? Math.min(1, left / sizes[i]) : 0;
  return [0, 1].map(axis => between(points[i][axis], points[i + 1][axis], part));
}

// Where a parcel is, `share` of the way through its ride: it pauses to be scanned.
function beltPosition(share, target) {
  if (share < SCAN_SHARE) return between(STATIONS.dropOff, STATIONS.label, ease(share / SCAN_SHARE));
  const onward = Math.max(0, (share - SCAN_SHARE - 0.12) / (1 - SCAN_SHARE - 0.12));
  return between(STATIONS.label, target, ease(Math.min(1, onward)));
}

export function conveyor(toy) {
  const exhibit = toy.closest('.exhibit');
  const view = toy.matches('.view') ? toy : toy.querySelector('.view');
  if (!exhibit || !view) return;
  const say = createStatus(exhibit);
  const depot = backdrop(paintDepot);
  const state = new Conveyor();

  let travel = 0; // how far the belt has rolled
  let riding = []; // {id, t, events} on the belt; `events` are still to be sent
  let slips = []; // {id, t} on the wire to billing; t below zero is still to leave
  let dropping = []; // {id, outcome, route, t} going down the chute
  let hold = []; // numbers of the parcels inside the van
  let away = 0; // seconds since the full van left, 0 while it is here
  let bounce = 0;

  const answer = text => say(text, true);

  // The running totals, in text under the status line.
  const totals = exhibit.querySelector('.totals');

  function report() {
    const {shipped, billed, waiting, ignored} = state.counts;
    if (totals)
      totals.textContent = `Shipped: ${shipped}. Billed: ${billed}. Waiting: ${waiting}. Repeats ignored: ${ignored}.`;
  }

  function drop(id, outcome, delay = 0) {
    if (isStill() || outcome === 'billed') return;
    const route = outcome === 'repeat' ? CHUTE_BIN : CHUTE_TRAY;
    dropping.push({id, outcome, route, t: -delay});
  }

  // A billing event reaches billing.
  function bill(id) {
    const outcome = state.arrive(id);
    drop(id, outcome);
    answer(
      {
        billed: `Parcel ${id} is billed, once.`,
        repeat: 'Already billed, so ignored.',
        waiting: `Billing is down. Parcel ${id}’s bill waits.`,
      }[outcome],
    );
    report();
  }

  // A parcel goes into the van.
  function load(id) {
    state.ship(id);
    hold.push(id);
    if (hold.length > HOLD.length) hold = [id];
    bounce = 0.25;
    if (state.broken) answer(`Parcel ${id} has shipped. Its bill waits.`);
    report();
  }

  // Finishes everything in flight, so that no number is ever left behind.
  function flush() {
    const parcels = riding;
    const events = slips;
    riding = [];
    slips = [];
    dropping = [];
    away = 0;
    events.forEach(slip => bill(slip.id));
    for (const {id, events: unsent} of parcels) {
      for (let i = 0; i < unsent; i++) bill(id);
      load(id);
    }
  }

  function send(events) {
    const id = state.issue();
    if (isStill()) {
      flush();
      for (let i = 0; i < events; i++) bill(id);
      load(id);
    } else {
      riding.push({id, t: 0, events});
      answer(events > 1 ? `Parcel ${id}’s scan is sent twice.` : `Parcel ${id} is on its way.`);
    }
    drawing?.redraw();
  }

  function fix() {
    const waiting = state.queue.length;
    const outcomes = state.fixBilling();
    outcomes.forEach(({id, outcome}, i) => {
      if (outcome === 'repeat') drop(id, outcome, i * 0.15);
    });
    const billed = outcomes.filter(o => o.outcome === 'billed').length;
    const repeats = waiting - billed;
    const ignored = repeats ? `, ${plural(repeats, 'repeat')} ignored` : '';
    answer(waiting ? `Billing is back: ${billed} billed${ignored}.` : 'Billing is back.');
  }

  function step(dt) {
    travel += dt * 34;
    bounce = Math.max(0, bounce - dt);
    for (const parcel of riding) {
      const before = parcel.t;
      parcel.t += dt;
      const scan = SCAN_SHARE * RIDE_SECONDS;
      if (before >= scan || parcel.t < scan) continue;
      for (let i = 0; i < parcel.events; i++) slips.push({id: parcel.id, t: -i * REPEAT_DELAY});
      parcel.events = 0;
    }
    for (const slip of slips) slip.t += dt;
    const delivered = slips.filter(slip => slip.t >= SLIP_SECONDS);
    slips = slips.filter(slip => slip.t < SLIP_SECONDS);
    delivered.forEach(slip => bill(slip.id));
    for (const slip of dropping) slip.t += dt;
    dropping = dropping.filter(slip => slip.t < DROP_SECONDS);
    const arrived = riding.filter(parcel => parcel.t >= RIDE_SECONDS);
    riding = riding.filter(parcel => parcel.t < RIDE_SECONDS);
    arrived.forEach(parcel => load(parcel.id));
    if (away) {
      away += dt;
      if (away >= AWAY_SECONDS) away = 0;
      else if (away >= AWAY_SECONDS / 2) hold = [];
    } else if (hold.length === HOLD.length && !riding.length && !bounce) {
      away = dt;
    }
  }

  // The van and its load, which drive away and back together.
  function paintCarrier(g) {
    const u = away / AWAY_SECONDS;
    const dx = away ? Math.round(110 * ease(1 - Math.abs(2 * u - 1))) : 0;
    const jolt = bounce > 0.12 ? 1 : 0;
    paintVan(g, dx, jolt);
    hold.forEach((id, i) => paintParcel(g, HOLD[i][0] + dx, HOLD[i][1] + jolt, id));
    if (!away) paintRamp(g);
  }

  // The stamp comes down on whatever is under the printer.
  function paintStamp({rect, block}) {
    const busy = riding.some(
      p => Math.abs(beltPosition(p.t / RIDE_SECONDS, HOLD[0][0]) - STATIONS.label) < 2,
    );
    const y = busy ? 123 : 110;
    rect(STATIONS.label - 3, 108, 6, y - 108, '#150a2a');
    rect(STATIONS.label - 1, 108, 2, y - 108, '#c5c0e2');
    block(STATIONS.label - 10, y, 20, 7, {fill: '#2858b8', light: '#d4e2ff', shade: '#173a80'});
    if (busy) rect(STATIONS.label - 9, y + 7, 18, 1, '#ff5c4a');
  }

  function paintCabinetLife({rect, line, disc, glow}) {
    const x = STATIONS.billing;
    const {broken} = state;
    glow(x + 2, 48, 13, broken ? '255,138,60' : '80,240,140', 0.55);
    disc(x + 2, 48, 3, broken ? ORANGE : LEAF.glint);
    rect(176, 56, 24, 22, broken ? '#4a1228' : '#0d0a2a');
    if (broken) {
      line(182, 61, 194, 73, ORANGE, 3);
      line(194, 61, 182, 73, ORANGE, 3);
      return;
    }
    const {billed} = state.counts;
    for (let row = 0; row < 4; row++)
      rect(179, 59 + row * 5, 8 + ((row * 7 + billed * 5) % 12), 2, LEAF.glint);
    if (billed) rect(182, 85, 12, 3, '#f6f3ea');
  }

  function paintBills(g) {
    const falling = new Set(dropping.filter(d => d.outcome === 'waiting').map(d => d.id));
    state.queue.slice(0, TRAY.shown).forEach((id, i) => {
      if (!falling.has(id)) paintSlip(g, TRAY.left + 1 + i * TRAY.step, TRAY.floor, id);
    });
    const landed = state.repeats.slice(
      0,
      state.repeats.length - dropping.filter(d => d.outcome === 'repeat').length,
    );
    landed.slice(-3).forEach((id, i) => paintSlip(g, BIN.x - 7 + i * 7, BIN.y - 13 + (i % 2), id));
    for (const {id, t} of slips) {
      if (t < 0) continue;
      const [x, y] = along(WIRE, ease(t / SLIP_SECONDS));
      paintSlip(g, x, y + SLIP.h / 2, id);
    }
    for (const {id, route, t} of dropping) {
      if (t < 0) continue;
      const [x, y] = along(route, ease(t / DROP_SECONDS));
      paintSlip(g, x, y + SLIP.h / 2, id);
    }
  }

  function paint(g) {
    g.ctx.drawImage(depot, 0, 0);
    paintRollers(g, travel);
    paintCarrier(g);
    for (const {id, t} of riding) paintParcel(g, beltPosition(t / RIDE_SECONDS, HOLD[0][0]), BELT, id);
    paintStamp(g);
    paintCabinetLife(g);
    paintBills(g);
  }

  function labels() {
    const sign = (text, x) => ({text, x, y: 30});
    const hidden = state.queue.length - TRAY.shown;
    return [
      sign('Drop-off', STATIONS.dropOff),
      sign('Label', STATIONS.label),
      state.broken ? {...sign('Down', STATIONS.billing), alarm: true} : sign('Billing', STATIONS.billing),
      sign('Carrier', STATIONS.carrier),
      {text: hidden > 0 ? `Queue, +${hidden} more` : 'Queue', x: 154, y: 209},
      {text: 'Repeats', x: BIN.x - 2, y: 209},
    ];
  }

  // The totals and buttons can still be visible below a scrolled-off belt.
  const drawing = mountDrawing(view, {
    paint,
    step,
    labels,
    activeArea: view.closest('figure') ?? view,
    maxElapsed: RIDE_SECONDS,
  });
  const buttons = bindActions(exhibit, {
    send: () => send(1),
    twice: () => send(2),
    break() {
      if (isStill()) flush();
      if (state.broken) fix();
      else {
        state.breakBilling();
        answer('Billing is down. Parcels still ship; their bills wait.');
      }
      buttons.break.textContent = state.broken ? 'Fix billing' : 'Break billing';
      report();
      drawing?.redraw();
    },
  });
  report();
  say('Billing is running. Try breaking it.');
}
