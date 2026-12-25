// The workshop: a robot reads the spec, builds a windmill and checks it against
// the spec. A flawed one goes back to the bench before it reaches the shelf.
import {bindActions, createStatus} from '../exhibit.js';
import {isStill} from '../motion.js';
import {backdrop, mountDrawing, INK} from './pixels.js';
import {paintMill, paintRobot} from './actors.js';
import {paintWorkshop} from './workshop-art.js';

const AT = {desk: 80, bench: 96, gate: 188, shelf: 254};
const WALK_SPEED = 62; // sheet pixels a second
const SHELF_SPOTS = [
  [287, 172],
  [287, 134],
  [287, 96],
];
const LABELS = [
  {text: 'Spec', x: 39, y: 210},
  {text: 'Build', x: 134, y: 210},
  {text: 'Check', x: 219, y: 210},
];
const LINES = {
  read: 'The robot reads the spec: four sails.',
  build: 'It builds the windmill at the bench.',
  check: 'The gate checks it against the spec.',
  fail: 'Check failed: a sail is missing.',
  back: 'It takes the windmill back to the bench.',
  fix: 'It adds the missing sail.',
  pass: 'Check passed. The lamp turns green.',
  shelve: 'The good windmill goes on the shelf.',
};
const LAMPS = {
  green: {fill: '#4fe08a', shine: '#d8ffe4', glow: '80,240,140'},
  orange: {fill: '#ff8a3c', shine: '#ffe0c0', glow: '255,138,60'},
  off: {fill: '#3a3458', shine: '#77709a'},
};

const walk = (to, {carrying = false, line} = {}) => ({name: 'walk', to, carrying, line});
const act = (name, seconds) => ({name, seconds});

function planRun(flawed) {
  const check = [walk(AT.gate, {carrying: true, line: 'check'}), act('check', 1.5)];
  const rework = [
    act('fail', 1.2),
    walk(AT.bench, {carrying: true, line: 'back'}),
    act('fix', 1.8),
    ...check,
  ];
  return [
    walk(AT.desk),
    act('read', 1.3),
    walk(AT.bench),
    act('build', 2.2),
    ...check,
    ...(flawed ? rework : []),
    act('pass', 1),
    walk(AT.shelf, {carrying: true, line: 'shelve'}),
    act('shelve', 0.8),
  ];
}

export function loop(view) {
  const exhibit = view.closest('.exhibit');
  if (!exhibit) return;
  const say = createStatus(exhibit);
  const room = backdrop(paintWorkshop);

  let queue = planRun(false);
  let now; // the step being performed
  let t = 0; // seconds into that step
  let clock = 0;
  let runs = 0;
  let flawed = false;
  const robot = {x: AT.desk, facing: -1};
  let part = null; // {sails, broken, place: 'bench' | 'gate' | 'hand'}
  let lamp = 'off';
  let shelf = 2; // windmills on the shelves

  // What changes the moment a step starts.
  const ENTER = {
    walk() {
      if (now.carrying && part) part.place = 'hand';
      if (now.line) say(LINES[now.line]);
    },
    read() {
      lamp = 'off';
      robot.facing = -1;
      part = null;
    },
    build() {
      part = {sails: 0, broken: flawed, place: 'bench'};
    },
    fix() {
      part.place = 'bench';
      lamp = 'orange';
    },
    check() {
      part.place = 'gate';
      lamp = 'off';
    },
    fail() {
      lamp = 'orange';
    },
    pass() {
      lamp = 'green';
    },
    shelve() {
      part = null;
      shelf = (shelf % SHELF_SPOTS.length) + 1;
    },
  };

  function begin() {
    if (!queue.length) {
      runs++;
      flawed = runs % 3 === 1;
      queue = planRun(flawed);
    }
    now = queue.shift();
    t = 0;
    if (['build', 'fix', 'check'].includes(now.name)) robot.facing = 1;
    if (now.name !== 'walk' && LINES[now.name]) say(LINES[now.name]);
    ENTER[now.name]?.();
  }

  // A complete picture of an outcome, for when nothing moves.
  function showStill(bad) {
    flawed = bad;
    queue = [];
    t = 0;
    lamp = bad ? 'orange' : 'green';
    shelf = bad ? 2 : 3;
    part = {sails: 4, broken: bad, place: bad ? 'hand' : 'gate'};
    Object.assign(robot, bad ? {x: 150, facing: -1} : {x: AT.gate, facing: 1});
    now = bad ? walk(AT.bench, {carrying: true}) : act('pass', 1);
  }

  function step(dt) {
    clock += dt;
    t += dt;
    if (now.name === 'walk') {
      const distance = now.to - robot.x;
      if (Math.abs(distance) <= WALK_SPEED * dt) {
        robot.x = now.to;
        begin();
      } else {
        robot.facing = Math.sign(distance);
        robot.x += robot.facing * WALK_SPEED * dt;
      }
      return;
    }
    if (now.name === 'build') part.sails = Math.min(4, Math.floor((t / now.seconds) * 5));
    if (now.name === 'fix' && t > now.seconds * 0.65) part.broken = false;
    if (t >= now.seconds) begin();
  }

  function send(bad) {
    if (isStill()) {
      showStill(bad);
      say(bad ? 'Check failed: a sail is missing.' : 'Check passed. Ready for the shelf.', true);
    } else {
      flawed = bad;
      runs++;
      queue = planRun(bad).slice(2); // straight to the bench
      lamp = 'off';
      part = null;
      begin();
      say(
        bad ? 'A flawed one is next. It will come back.' : 'A good windmill is next. It should pass.',
        true,
      );
    }
    drawing?.redraw();
  }

  function needleAngle(time) {
    if (lamp === 'green') return -Math.PI * 0.2;
    if (lamp === 'orange') return -Math.PI * 0.8;
    if (now.name !== 'check') return -Math.PI * 0.75 + 0.06 * Math.sin(time * 2);
    const swing = Math.sin(t * 9) * 0.9 * Math.max(0, 1 - t / now.seconds);
    const drop = part.broken && t > now.seconds * 0.7 ? -0.7 : 0;
    return -Math.PI / 2 + swing + drop;
  }

  // The gate's dial, signal lamp and scanning beam.
  function paintGate({rect, disc, line, glow}, time) {
    const angle = needleAngle(time);
    line(219, 112, Math.round(219 + 9 * Math.cos(angle)), Math.round(112 + 9 * Math.sin(angle)), '#c8434a');
    disc(219, 112, 1, INK);
    const light = LAMPS[lamp];
    if (light.glow) glow(219, 85, 24, light.glow, 0.5);
    disc(219, 86, 8, INK);
    disc(219, 86, 7, light.fill);
    disc(217, 83, 2, light.shine);
    rect(211, 90, 17, 4, '#55496e');
    rect(211, 90, 17, 1, '#a99cc8');
    if (now.name !== 'check') return;
    const y = 126 + Math.abs(((t * 40) % 48) - 24);
    rect(200, y, 38, 2, 'rgba(130,255,243,.75)');
    rect(200, y - 3, 38, 8, 'rgba(130,255,243,.12)');
  }

  function paintShelf(g, time) {
    for (let i = 0; i < shelf; i++) {
      // The newest one has not caught the draught yet.
      paintMill(g, ...SHELF_SPOTS[i], {turn: i === shelf - 1 ? 0 : time * (0.6 + i * 0.3)});
    }
  }

  function paintWork(g, time) {
    const x = Math.round(robot.x);
    const flaw = !!part?.broken && now.name !== 'build';
    if (part?.place === 'bench') paintMill(g, 138, 143, {sails: part.sails, flawed: flaw});
    if (part?.place === 'gate') paintMill(g, 219, 152, {flawed: flaw});
    const carrying = part?.place === 'hand';
    const pose = carrying ? 'carry' : now.name === 'fix' ? 'build' : now.name;
    const walked = now.name === 'walk' ? clock : 0;
    paintRobot(g, {x, facing: robot.facing, walked, pose, t: time});
    if (carrying) paintMill(g, x + robot.facing * 21, 187, {flawed: flaw});
  }

  function paintSparks({rect}) {
    if ((now.name === 'build' || now.name === 'fix') && Math.floor(clock * 7) % 2 === 0) {
      for (const [dx, dy] of [
        [-5, -7],
        [6, -9],
        [9, -2],
        [-8, -1],
        [2, -13],
      ]) {
        rect(128 + dx, 136 + dy, 2, 2, '#fff0b0');
        rect(128 + dx / 2, 136 + dy / 2, 1, 1, '#f47b45');
      }
    }
    if (now.name !== 'pass') return;
    for (let i = 0; i < 5; i++) {
      const x = 196 + i * 12;
      const y = 134 + (i % 2) * 14 - t * 8;
      rect(x - 2, y, 5, 1, '#d8ffe4');
      rect(x, y - 2, 1, 5, '#d8ffe4');
    }
  }

  function paint(g) {
    g.ctx.drawImage(room, 0, 0);
    paintGate(g, clock);
    paintShelf(g, clock);
    paintWork(g, clock);
    paintSparks(g);
  }

  begin();
  // Someone who sees no motion gets a finished, checked part.
  if (isStill()) showStill(false);
  const drawing = mountDrawing(view, {paint, step, labels: () => LABELS});
  bindActions(exhibit, {good: () => send(false), flawed: () => send(true)});
  say('The robot builds from a spec, then checks.');
}
