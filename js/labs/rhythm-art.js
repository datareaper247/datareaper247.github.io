// A flower above the canal. Each petal represents one position in the sequence.
// The gold petals reach farther. Fine, stepped outlines keep the town's pixel scale.
import {backdrop, noise, LAMP, GLOW, WHITE, TEAL, ORANGE, NIGHT, BRASS} from './pixels.js';
import {long, LENGTH} from './pattern.js';

const X = 155,
  Y = 104;
const STEP = (2 * Math.PI) / LENGTH;
const point = (angle, distance, offset = 0) => [
  X + Math.sin(angle) * distance + Math.cos(angle) * offset,
  Y - Math.cos(angle) * distance + Math.sin(angle) * offset,
];

function sky(g) {
  const {rect, disc, line, pool} = g;
  rect(0, 0, 310, 220, NIGHT[0]);
  pool(154, 122, 200, 202, {rgb: '64,44,138', alpha: 0.46});
  pool(155, 204, 230, 110, {rgb: '170,50,100', alpha: 0.47});
  for (let i = 0; i < 400; i++) {
    const x = Math.floor(noise(i) * 310),
      y = Math.floor(noise(401 + i) * 192);
    if (Math.hypot(x - X, y - Y) < 92) continue;
    rect(x, y, 1, 1, ['#605996', '#a19bde', '#d4e2ff', '#7660ab'][i % 4]);
    if (i % 13 === 0) {
      line(x - 1, y, x + 1, y, GLOW);
      line(x, y - 2, x, y + 2, GLOW);
      rect(x, y, 1, 1, WHITE);
    }
  }
  for (const side of [0, 1]) {
    for (let i = 0; i < 20; i++) {
      const x = noise(i + side * 191) * 106;
      const y = 135 + noise(i + side * 200) * 55;
      const w = 3 + noise(i + 30) * 30;
      const start = side ? 310 - x - w : x;
      rect(start, y, w, 1, i % 3 === 0 ? '#ab5078' : '#633574');
      rect(start + 4, y - 2, w * 0.68, 2, '#432467');
    }
    for (let i = 0; i < 15; i++) {
      const base = side ? 310 - i * 9 : i * 9;
      const roof = 155 + Math.round(noise(i + side * 15) * 22) + Math.round(i * 1.65);
      rect(base - 4, roof, 9, 204 - roof, NIGHT[0]);
      g.polygon(
        [
          [base - 4, roof],
          [base, roof - (i % 3 ? 5 : 12)],
          [base + 4, roof],
        ],
        NIGHT[0],
      );
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 2; k++) {
          if (noise(i * 8 + j * 2 + k + side * 121) < 0.52)
            rect(base - 2 + 4 * k, roof + 2 + j * 5, 2, 3, j % 2 ? ORANGE : LAMP);
        }
    }
  }
  rect(0, 197, 310, 23, NIGHT[0]);
  for (let i = 0; i < 470; i++) {
    const x = noise(i * 2) * 310,
      y = 197 + noise(i * 2 + 1) * 23;
    const glow = Math.abs(x - X) < (y - 194) * 1.25;
    rect(
      x,
      y,
      noise(i + 256) * 8 + 1,
      1,
      glow ? [GLOW, LAMP, ORANGE][i % 3] : ['#773669', '#33235d', '#c45c66', '#352777', '#513069'][i % 5],
    );
  }
  for (const radius of [88, 91, 97, 135]) {
    for (let i = 0; i < 720; i++) {
      const [x, y] = point((Math.PI * i) / 360, radius);
      if (y < 191 && (radius !== 97 || i % 4 === 0)) rect(x, y, 1, 1, radius === 91 ? '#ab6e72' : '#493065');
    }
  }
  for (let i = 0; i < 64; i++) {
    const a = (STEP * i) / 8;
    const size = i % 8 === 0 ? 4 : i % 4 === 0 ? 2 : 0;
    line(...point(a, 91), ...point(a, 91 + size), size ? GLOW : BRASS.fill);
    if (i % 8 === 4) disc(...point(a, 82), 1, LAMP);
  }
  // An inset, indigo lattice beneath the editable petals.
  for (let i = 0; i < 16; i++) {
    const a = (STEP * i) / 2;
    const p = [point(a, 12), point(a, 54, -13), point(a, 76), point(a, 54, 13), point(a, 12)];
    g.path(p, '#82608a');
    g.path([point(a, 24), point(a, 54, -9), point(a, 72), point(a, 54, 9), point(a, 24)], '#593b76');
  }
}

function petal(g, i, heavy, active) {
  const a = i * STEP;
  const length = (heavy ? 82 : 59) + (active ? 4 : 0);
  const c = heavy
    ? ['#62254b', '#ae3946', '#f17139', LAMP, GLOW]
    : ['#142859', '#135673', '#13908e', '#5bcdbf', '#b7fff2'];
  const p = (u, v) => point(a, u * length, v * length * 0.26);
  const leaf = (h, w) => [
    p(0.12, 0),
    p(0.41, -0.66 * w),
    p(0.64, -w),
    p(0.77, -0.86 * w),
    p(0.91 * h, -0.36 * w),
    p(h, 0),
    p(0.91 * h, 0.36 * w),
    p(0.77, 0.86 * w),
    p(0.64, w),
    p(0.41, 0.66 * w),
    p(0.12, 0),
  ];
  const edge = leaf(1, 1);
  if (active) g.glow(...p(0.73, 0), 28, '255,196,92', 0.45);
  g.polygon(edge, c[0]);
  g.path(edge, active ? WHITE : c[3], active ? 2 : 1);
  g.polygon(leaf(0.95, 0.83), c[1]);
  g.polygon([p(0.19, 0), p(0.58, -0.59), p(0.73, -0.6), p(0.92, 0), p(0.73, 0.6), p(0.58, 0.59)], c[2]);
  g.polygon([p(0.2, 0), p(0.63, -0.37), p(0.82, 0), p(0.63, 0.37)], c[3]);
  g.path([p(0.26, 0), p(0.63, -0.37), p(0.82, 0)], c[4]);
  g.path([p(0.53, -0.75), p(0.64, -0.83), p(0.77, -0.71), p(0.95, 0)], c[4]);
  g.line(...p(0.18, 0), ...p(0.84, 0), c[0]);
  g.disc(...p(0.64, 0), heavy ? 5 : 4, c[0]);
  g.disc(...p(0.64, 0), heavy ? 3 : 2, c[4]);
  g.disc(...p(0.64, 0), 1, WHITE);
  g.disc(...point(a, 92), active ? 4 : 2, active ? WHITE : c[3]);
  if (!heavy) for (const d of [66, 71, 76]) g.disc(...point(a, d), 1, c[3]);
}

export function rhythmArt() {
  const fixed = backdrop(sky);
  return (g, pattern, active = -1) => {
    g.ctx.drawImage(fixed, 0, 0);
    for (let i = 0; i < LENGTH; i++) petal(g, i, long(pattern, i), i === active);
    for (let i = 0; i < 16; i++) {
      const a = (i * STEP) / 2;
      const tip = point(a, i % 2 ? 32 : 25);
      const points = [point(a, 4), point(a, 18, -4), tip, point(a, 18, 4), point(a, 4)];
      g.polygon(points, i % 2 ? '#581e44' : '#7f353c');
      g.path(points, i % 2 ? LAMP : ORANGE);
      g.line(...point(a, 9), ...point(a, 20), GLOW);
    }
    for (const [r, c] of [
      [13, BRASS.deep],
      [11, LAMP],
      [9, '#a43548'],
      [7, ORANGE],
      [5, GLOW],
      [2, WHITE],
    ])
      g.disc(X, Y, r, c);
  };
}

export function petalAt(x, y) {
  const r = Math.hypot(x - X, y - Y);
  if (r < 15 || r > 97) return -1;
  return (Math.round(Math.atan2(x - X, Y - y) / STEP) + LENGTH) % LENGTH;
}
