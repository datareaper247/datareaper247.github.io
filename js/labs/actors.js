// The workshop's moving parts: the little windmill and the robot that builds it.
import {INK, SHADOW, WHITE, LAMP, ORANGE, ENAMEL, BRASS, STEEL} from './pixels.js';

const FEET = 198; // where the robot stands

/** The part: a little windmill standing on (x, y). A flawed one is missing a sail. */
export function paintMill({rect, line, trapezoid, disc}, x, y, {sails = 4, flawed = false, turn = 0} = {}) {
  rect(x - 9, y - 2, 19, 3, SHADOW);
  trapezoid([x - 7, x + 8, y], [x - 4, x + 5, y - 15], INK);
  trapezoid([x - 6, x + 7, y - 1], [x - 3, x + 4, y - 14], '#b5533c');
  trapezoid([x - 6, x - 2, y - 1], [x - 3, x - 1, y - 14], '#d9744f');
  rect(x - 1, y - 6, 3, 5, '#4e1f24');
  rect(x - 1, y - 11, 3, 3, LAMP);
  trapezoid([x - 5, x + 6, y - 14], [x, x + 1, y - 20], INK);
  trapezoid([x - 3, x + 4, y - 14], [x, x + 1, y - 18], '#4b416b');
  const hubY = y - 16;
  for (let i = 0; i < sails; i++) {
    const angle = turn + Math.PI / 4 + (i * Math.PI) / 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    if (flawed && i === 3) {
      line(x, hubY, x + Math.round(dx * 4), hubY + Math.round(dy * 4), WHITE);
      continue;
    }
    const tip = [Math.round(x + dx * 12), Math.round(hubY + dy * 12)];
    line(x, hubY, ...tip, INK, 3);
    for (let d = 4; d <= 11; d++) {
      for (let across = 0; across <= 3; across++) {
        rect(x + dx * d - dy * across, hubY + dy * d + dx * across, 1.6, 1.6, d % 3 ? WHITE : '#a9a3c8');
      }
    }
    line(x, hubY, ...tip, BRASS.fill);
  }
  disc(x, hubY, 2, INK);
  rect(x - 1, hubY - 1, 2, 2, BRASS.light);
}

const PLATE = {fill: WHITE, light: '#fff', shade: '#b3acd0'};

function paintLegs({rect, block}, x, facing, step) {
  rect(x - 14, FEET - 2, 29, 4, SHADOW);
  for (const [dx, lifted] of [
    [-8, step === 1],
    [3, step === 3],
  ]) {
    const lift = lifted ? 2 : 0;
    block(x + dx + 1, FEET - 10 - lift, 5, 8, {fill: '#77709a', light: '#a9a3c8'});
    block(x + dx - 1 + facing, FEET - 4 - lift, 9, 5, ENAMEL);
  }
}

function paintTorso({rect, block}, x, top, failing) {
  block(x - 11, top, 23, 17, PLATE);
  block(x - 7, top + 3, 15, 10, ENAMEL);
  rect(x - 4, top + 6, 3, 3, failing ? ORANGE : LAMP);
  rect(x + 2, top + 6, 4, 1, '#cfe0ff');
  rect(x + 2, top + 9, 3, 1, '#cfe0ff');
}

// A head with a lit visor that looks where it is going.
function paintHead({rect, block, disc}, x, top, facing, pose, t) {
  rect(x - 2, top + 14, 5, 4, '#55496e');
  rect(x, top - 6, 1, 6, STEEL.fill);
  disc(x, top - 6, 2, ORANGE);
  rect(x - 1, top - 7, 1, 1, '#ffe0c0');
  block(x - 12, top, 25, 15, PLATE);
  block(x - 9 + facing * 2, top + 3, 19, 9, {fill: '#1d1838', light: '#3a3458'});
  const blinking = t % 3.4 < 0.14;
  for (const dx of [-5, 3]) {
    rect(
      x + facing * 3 + dx,
      top + (blinking ? 7 : 5),
      3,
      blinking ? 1 : 4,
      pose === 'fail' ? '#ffb36e' : '#82fff3',
    );
  }
  for (const side of [x - 15, x + 12]) block(side, top + 5, 4, 6, BRASS);
}

function paintArm({line, block}, fromX, fromY, x, y) {
  line(fromX, fromY, x, y, INK, 5);
  line(fromX, fromY, x, y, STEEL.fill, 3);
  block(x - 3, y - 3, 6, 6, BRASS);
}

// One arm swings the hammer while the other steadies the work.
function paintHammering(g, x, top, facing, t) {
  const raised = Math.floor(t * 7) % 2;
  const hand = [x + facing * 21, top + (raised ? -6 : 8)];
  const head = [hand[0] + facing * 7, hand[1] - (raised ? 8 : -1)];
  paintArm(g, x - facing * 10, top + 4, x - facing * 14, top + 14);
  paintArm(g, x + facing * 9, top + 4, ...hand);
  g.line(...hand, ...head, INK, 4);
  g.line(...hand, ...head, '#b9713f', 2);
  g.block(head[0] - 4, hand[1] - (raised ? 12 : 3), 9, 6, {fill: '#8a90b0', light: '#fff', shade: '#4b516e'});
  g.block(hand[0] - 3, hand[1] - 3, 6, 6, BRASS);
}

// Where each pose puts the hands: [side, x from the body, y below the shoulders].
const HANDS = {
  carry: facing => [
    [facing, 18, 9],
    [-facing, 14, 13],
  ],
  read: () => [
    [-1, 15, 6],
    [1, 14, 12],
  ],
  rest: () => [
    [-1, 14, 13],
    [1, 14, 13],
  ],
};

/**
 * The robot at `x`. `walked` is the walking clock (0 when standing); `pose` is
 * 'build', 'carry', 'read', 'fail' or anything else to rest.
 */
export function paintRobot(g, {x, facing, walked, pose, t}) {
  const bob = walked ? Math.floor(walked * 8) % 2 : 0;
  const top = FEET - 25 - bob;
  paintLegs(g, x, facing, walked ? Math.floor(walked * 8) % 4 : 0);
  paintTorso(g, x, top, pose === 'fail');
  paintHead(g, x, top - 18 + (pose === 'read' ? 2 : 0), facing, pose, t);
  if (pose === 'build') return paintHammering(g, x, top, facing, t);
  for (const [side, reach, drop] of (HANDS[pose] ?? HANDS.rest)(facing)) {
    paintArm(g, x + side * 10, top + 4, x + side * reach, top + drop);
  }
}
