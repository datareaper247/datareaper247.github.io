// One hand draws every live picture. Each is painted in whole pixels on a
// 310 x 220 sheet (31:22, the shape of an exhibit's view) and enlarged without
// smoothing, with colours sampled from the canal artwork, a dark outline, light
// from the upper left with a warm lamp pool, and dithered shadows.
import {animate} from '../motion.js';

export const SHEET = {w: 310, h: 220};

// Colours that are not a material: the night, its lights and its lettering.
export const INK = '#150a2a';
export const SHADOW = 'rgba(10,4,32,.55)';
export const WHITE = '#f6f3ea';
export const LAMP = '#fdc25e';
export const GLOW = '#ffe39a';
export const ORANGE = '#f07c4c';
export const CORAL = '#f6654b';
export const ROSE = '#ae456b';
export const NIGHT = ['#0d0a2a', '#130d36', '#1c1143', '#2d1651', '#4d2263', '#702f6e'];

// Materials, each a ramp from the deepest shadow to the glint.
const ramp = (deep, shade, fill, light, glint) => ({deep, shade, fill, light, glint});
export const WOOD = ramp('#2a0f26', '#4d1e35', '#74343c', '#a45540', '#d9844a');
export const BRICK = ramp('#22092a', '#3a1234', '#521c43', '#6e2a4c', '#a44e50');
export const STEEL = ramp('#2c2450', '#57508a', '#8c86b6', '#c5c0e2', '#ffffff');
export const BRASS = ramp('#4e2524', '#93562a', '#cf8a35', '#f6b84a', '#ffe9a0');
export const ENAMEL = ramp('#0d1a52', '#173a80', '#2858b8', '#5d8ae0', '#d4e2ff');
export const SLATE = ramp('#0e0822', '#1d1540', '#2e2458', '#4a3f7c', '#8b7fbc');
export const IVORY = ramp('#584878', '#9a89b4', '#d8ccdf', '#f3ece8', '#ffffff');
export const TEAL = ramp('#07263a', '#0c4a5a', '#12707c', '#25999c', '#8fe6d8');
export const LEAF = ramp('#08261f', '#0f4434', '#1b6a46', '#2f9459', '#a0e8a8');
export const RED = ramp('#3c0b2a', '#7a1f3a', '#b83848', '#e8605a', '#ffb4a0');

// 4 x 4 ordered dither: a pixel is inked when its threshold is below `level`.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const inked = (x, y, level) => BAYER[(y & 3) * 4 + (x & 3)] < level;

/** A repeatable number in [0, 1), so every visit paints the same grain. */
export const noise = i => {
  const value = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Whole-pixel drawing commands for a 2D context. */
export function painter(ctx) {
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const dither = (x, y, w, h, color, level = 8) => {
    ctx.fillStyle = color;
    for (let row = Math.round(y); row < Math.round(y + h); row++)
      for (let column = Math.round(x); column < Math.round(x + w); column++)
        if (inked(column, row, level)) ctx.fillRect(column, row, 1, 1);
  };

  // The shadow an object throws down and to the right. It starts at the object's
  // own edge, solid where they touch and dithered as it fades.
  const shadow = (x, y, w, h, reach = 4) => {
    rect(x + 1, y + 1, w, h, 'rgba(10,4,32,.4)');
    dither(x + 2, y + h + 1, w, reach - 1, SHADOW, 8);
    dither(x + w + 1, y + 2, reach - 1, h - 1, SHADOW, 8);
  };

  // A solid: clipped corners, dark outline, lit top and left, shaded bottom and
  // right, and `depth` rows of front face below the top.
  const block = (x, y, w, h, m, {depth = 0, outline = INK} = {}) => {
    const {fill, light = fill, shade = fill, glint = light, deep = shade} = m;
    const tall = h + depth;
    rect(x + 1, y, w - 2, tall, outline);
    rect(x, y + 1, w, tall - 2, outline);
    rect(x + 1, y + 1, w - 2, tall - 2, fill);
    rect(x + 1, y + 1, w - 3, 1, light);
    rect(x + 1, y + 1, 1, h - 3, light);
    rect(x + 1, y + 1, 2, 1, glint);
    rect(x + 2, y + h - 2, w - 3, 1, shade);
    rect(x + w - 2, y + 2, 1, h - 3, shade);
    if (depth) {
      rect(x + 1, y + h - 1, w - 2, depth, shade);
      rect(x + 1, y + h - 1, w - 2, 1, light);
      dither(x + 1, y + h + depth - 3, w - 2, 2, deep, 8);
    }
  };

  const disc = (cx, cy, radius, color) => {
    ctx.fillStyle = color;
    for (let y = -radius; y <= radius; y++) {
      const half = Math.floor(Math.sqrt((radius + 0.4) ** 2 - y * y));
      ctx.fillRect(Math.round(cx) - half, Math.round(cy) + y, 2 * half + 1, 1);
    }
  };

  // A round solid seen from above, such as a capacitor or a reel.
  const knob = (cx, cy, radius, m) => {
    disc(cx + 2, cy + 2, radius, SHADOW);
    disc(cx, cy, radius, INK);
    disc(cx, cy, radius - 1, m.shade);
    disc(cx - 1, cy - 1, Math.max(1, radius - 2), m.fill);
    if (radius > 3) disc(cx - Math.round(radius / 3), cy - Math.round(radius / 3), 1, m.glint);
  };

  const line = (x0, y0, x1, y1, color, width = 1) => {
    ctx.fillStyle = color;
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const offset = (width - 1) / 2;
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = y0 + ((y1 - y0) * i) / steps;
      ctx.fillRect(Math.round(x - offset), Math.round(y - offset), width, width);
    }
  };

  const path = (points, color, width) => {
    for (let i = 1; i < points.length; i++) line(...points[i - 1], ...points[i], color, width);
  };

  // A round cable: shadow, outline, colour and a lit upper side.
  const cable = (points, color, light, width = 2) => {
    const moved = (dx, dy) => points.map(([x, y]) => [x + dx, y + dy]);
    path(moved(2, 3), 'rgba(10,4,32,.4)', width);
    path(points, INK, width + 2);
    path(points, color, width);
    path(moved(0, -Math.floor(width / 2)), light, 1);
  };

  // Scanline fill, so that slopes stay stepped instead of anti-aliased.
  const polygon = (points, color) => {
    ctx.fillStyle = color;
    const heights = points.map(point => point[1]);
    for (let y = Math.min(...heights); y < Math.max(...heights); y++) {
      const crossings = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if (ay <= y + 0.5 !== by <= y + 0.5) crossings.push(ax + ((bx - ax) * (y + 0.5 - ay)) / (by - ay));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        ctx.fillRect(Math.round(crossings[i]), y, Math.round(crossings[i + 1]) - Math.round(crossings[i]), 1);
      }
    }
  };

  // A shape with level top and bottom edges, each given as [left, right, y].
  const trapezoid = ([left, right, top], [bottomLeft, bottomRight, bottom], color) =>
    polygon(
      [
        [left, top],
        [right, top],
        [bottomRight, bottom],
        [bottomLeft, bottom],
      ],
      color,
    );

  // Soft light made of stepped rings, so it stays pixel-crisp.
  const glow = (cx, cy, radius, rgb, alpha) => {
    for (let i = 3; i >= 1; i--) disc(cx, cy, Math.round((radius * i) / 3), `rgba(${rgb},${alpha / 3})`);
  };

  // The pool a lamp throws on a surface: brightest at the centre, with each
  // step dithered into the next. `top` and `bottom` clip it to the surface.
  const pool = (cx, cy, rx, ry, {rgb = '255,150,80', alpha = 0.3, top = 0, bottom = SHEET.h} = {}) => {
    for (let y = Math.max(top, cy - ry); y < Math.min(bottom, cy + ry); y++) {
      for (let x = Math.max(0, cx - rx); x < Math.min(SHEET.w, cx + rx); x++) {
        const reach = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (reach >= 1) continue;
        const step = (1 - reach) * 4;
        const level = Math.floor(step) + (inked(x, y, Math.round((step % 1) * 16)) ? 1 : 0);
        if (level) rect(x, y, 1, 1, `rgba(${rgb},${(alpha * level) / 4})`);
      }
    }
  };

  // Boards running across, each with its own tone, grain, knots and end joints.
  const planks = (x, y, w, h, {board = 22, m = WOOD, seed = 1, grain = 5} = {}) => {
    const tones = [m.shade, m.fill, m.shade];
    for (let top = y, row = 0; top < y + h; top += board, row++) {
      const tall = Math.min(board, y + h - top);
      const tone = tones[Math.floor(noise(seed + row) * tones.length)];
      rect(x, top, w, tall, tone);
      rect(x, top, w, 1, m.light);
      rect(x, top + tall - 1, w, 1, m.deep);
      for (let i = 0; i < w / grain; i++) {
        const key = seed + row * 97 + i;
        const long = 4 + Math.floor(noise(key + 2) * 14);
        const gx = x + Math.floor(noise(key) * (w - long));
        const gy = top + 2 + Math.floor(noise(key + 1) * Math.max(1, tall - 4));
        rect(gx, gy, long, 1, noise(key + 3) < 0.6 ? m.deep : m.light);
        if (noise(key + 4) < 0.04 && tall > 9) {
          rect(gx, gy - 2, 5, 5, m.shade);
          rect(gx + 1, gy - 1, 3, 3, m.deep);
          rect(gx + 2, gy, 1, 1, m.fill);
        }
      }
      const joint = x + Math.floor(noise(seed + row * 13) * w);
      rect(joint, top + 1, 1, tall - 2, m.deep);
      rect(joint + 1, top + 1, 1, tall - 2, m.light);
      for (const dx of [-4, 4]) rect(joint + dx, top + Math.floor(tall / 2), 2, 2, m.deep);
    }
  };

  // The town's brickwork: small uneven bricks in a few close tones.
  const bricks = (x, y, w, h, {seed = 3, m = BRICK} = {}) => {
    rect(x, y, w, h, m.deep);
    for (let top = y, row = 0; top < y + h; top += 5, row++) {
      for (let left = x - (row % 2 ? 6 : 0); left < x + w; left += 12) {
        const from = Math.max(x, left);
        const long = Math.min(left + 11, x + w) - from;
        const tall = Math.min(4, y + h - top);
        if (long <= 0) continue;
        const chance = noise(seed + row * 41 + left);
        rect(from, top, long, tall, chance < 0.12 ? m.light : chance < 0.5 ? m.fill : m.shade);
        if (chance > 0.82) rect(from, top, long, 1, m.light);
      }
    }
  };

  // Brushed metal: fine streaks along the length.
  const brushed = (x, y, w, h, m = STEEL, seed = 5) => {
    rect(x, y, w, h, m.fill);
    for (let i = 0; i < (w * h) / 14; i++) {
      const long = 3 + Math.floor(noise(seed + i) * 9);
      rect(
        x + noise(seed + i + 1) * Math.max(0, w - long),
        y + noise(seed + i + 2) * h,
        Math.min(long, w),
        1,
        noise(seed + i + 3) < 0.5 ? m.shade : m.light,
      );
    }
  };

  // The town's street lantern, hung indoors: every drawing is lit by this one.
  // (x, y) is the middle of its cap; `chain` is how far above it the chain starts.
  const lantern = (x, y, chain = y) => {
    for (let at = y - chain; at < y - 3; at += 3) rect(x - 1, at, 2, 2, BRASS.shade);
    glow(x, y + 9, 20, '255,170,80', 0.42);
    rect(x - 2, y - 4, 5, 3, INK);
    rect(x - 1, y - 3, 3, 1, BRASS.light);
    trapezoid([x - 4, x + 5, y - 2], [x - 9, x + 10, y + 4], INK);
    trapezoid([x - 3, x + 4, y - 1], [x - 7, x + 8, y + 3], BRASS.shade);
    rect(x - 4, y - 1, 3, 1, BRASS.glint);
    trapezoid([x - 7, x + 8, y + 4], [x - 4, x + 5, y + 15], INK);
    trapezoid([x - 6, x + 7, y + 4], [x - 3, x + 4, y + 14], ORANGE);
    trapezoid([x - 4, x + 4, y + 5], [x - 2, x + 2, y + 13], LAMP);
    rect(x - 2, y + 6, 3, 5, GLOW);
    rect(x - 1, y + 7, 1, 3, '#fffdf0');
    rect(x, y + 4, 1, 11, BRASS.shade);
    rect(x - 4, y + 14, 9, 3, INK);
    rect(x - 3, y + 15, 7, 1, BRASS.fill);
  };

  // Lamp light falling on whatever has been painted: it warms, it never covers.
  const light = (cx, cy, rx, ry, alpha = 0.12) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    pool(cx, cy, rx, ry, {rgb: '255,120,60', alpha});
    ctx.restore();
  };

  // A pane: tinted, with two slanting reflections.
  const glass = (x, y, w, h, tint = 'rgba(120,170,255,.14)') => {
    rect(x, y, w, h, tint);
    for (const [from, width] of [
      [0.18, 3],
      [0.34, 1],
    ]) {
      for (let row = 0; row < h; row++) {
        const left = Math.round(x + w * from + (h - row) * 0.45);
        if (left + width < x + w) rect(left, y + row, width, 1, 'rgba(214,226,255,.2)');
      }
    }
  };

  return {
    ctx,
    rect,
    dither,
    shadow,
    block,
    disc,
    knob,
    line,
    path,
    cable,
    polygon,
    trapezoid,
    glow,
    pool,
    planks,
    bricks,
    brushed,
    glass,
    lantern,
    light,
  };
}

/** Paints a scene's fixed scenery once, to be copied into every frame. */
export function backdrop(paint) {
  const canvas = createCanvas(SHEET.w, SHEET.h);
  paint(painter(canvas.getContext('2d')));
  return canvas;
}

// Labels are real type at a fixed CSS size, drawn after the pixels are
// enlarged, so they are equally legible at every width. There is one plate,
// the town's street sign: enamel blue, or brick red for trouble.
const LABEL_PX = 16;
const LABEL_FONT = '"Big Shoulders", sans-serif';
// Narrower views than this have no room for labels marked `wide`.
const WIDE_VIEW = 480;

function drawLabels(ctx, labels, viewWidth) {
  const scale = ctx.canvas.width / viewWidth;
  const size = LABEL_PX * scale;
  const unit = ctx.canvas.width / SHEET.w;
  const rim = Math.max(1, Math.round(scale));
  ctx.font = `700 ${size}px ${LABEL_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const {text, x, y, wide, alarm} of labels) {
    if (wide && viewWidth < WIDE_VIEW) continue;
    const width = Math.round(ctx.measureText(text).width + 12 * scale);
    const height = Math.round(size * 1.45);
    const left = Math.round(
      Math.min(Math.max(x * unit - width / 2, 3 * rim), ctx.canvas.width - width - 3 * rim),
    );
    const top = Math.round(y * unit - height / 2);
    const fill = alarm ? RED.fill : ENAMEL.fill;
    for (const [out, color] of [
      [3 * rim, INK],
      [2 * rim, fill],
      [rim, WHITE],
      [0, fill],
    ]) {
      ctx.fillStyle = color;
      ctx.fillRect(left - out, top - out, width + 2 * out, height + 2 * out);
    }
    ctx.fillStyle = WHITE;
    ctx.fillText(text, left + width / 2, top + height / 2 + size * 0.08);
  }
}

/**
 * Puts a live drawing into an exhibit's view.
 *   paint(g)  draws the sheet for the current state
 *   labels()  text to lay over it, in sheet coordinates
 *   step(dt)  advances the animation
 */
export function mountDrawing(view, {paint, labels = () => [], step, activeArea = view, maxElapsed}) {
  const canvas = view?.querySelector('canvas');
  const screen = canvas?.getContext('2d');
  if (!screen) return null;
  canvas.setAttribute('aria-hidden', 'true');
  const sheet = createCanvas(SHEET.w, SHEET.h);
  const pixels = painter(sheet.getContext('2d'));

  // A whole number of canvas pixels per sheet pixel, at device resolution.
  function fit() {
    const wanted = view.clientWidth * (window.devicePixelRatio || 1);
    const zoom = Math.max(1, Math.ceil(wanted / SHEET.w - 0.01));
    if (canvas.width === SHEET.w * zoom && canvas.height === SHEET.h * zoom) return;
    canvas.width = SHEET.w * zoom;
    canvas.height = SHEET.h * zoom;
  }

  function draw() {
    if (!view.clientWidth) return;
    fit();
    paint(pixels);
    screen.imageSmoothingEnabled = false;
    screen.drawImage(sheet, 0, 0, canvas.width, canvas.height);
    drawLabels(screen, labels(), view.clientWidth);
  }

  const drawing = animate(activeArea, {step, draw, maxElapsed});
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(view);
  document.fonts?.load(`700 ${LABEL_PX}px "Big Shoulders"`).then(draw, () => {});
  draw();
  return drawing;
}
