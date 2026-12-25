// What moves through the home page town: gulls, and launches carrying parcels.

const asset = name => new URL(`../../assets/${name}`, import.meta.url).href;

// Source rectangles of the four wing positions in gulls.webp.
const GULL_FRAMES = [
  [88, 111, 113, 113],
  [335, 137, 129, 84],
  [581, 169, 171, 50],
  [890, 179, 105, 73],
];
const GULL_SCALES = [0.22, 0.21, 0.2, 0.24];
const GULL_ANCHORS = [0.77, 0.7, 0.56, 0.34]; // keeps the body level as wings move
const WINGBEAT = [0, 1, 2, 3, 3, 2, 1, 0, 1, 2, 2, 2, 2, 2, 2, 2];
// Offsets from the lead bird, and size.
const FLOCK = [
  [0, 0, 1],
  [-53, -22, 0.83],
  [-107, -40, 0.66],
  [-64, 25, 0.89],
  [-142, 39, 0.63],
  [-191, 25, 0.79],
];

/** Loads the sprites; resolves to null if either fails, leaving the still art. */
export async function loadSprites() {
  const [launch, gulls] = [new Image(), new Image()];
  launch.src = asset('launch.webp');
  gulls.src = asset('gulls.webp');
  try {
    await Promise.all([launch.decode(), gulls.decode()]);
    return {launch, gulls};
  } catch {
    return null;
  }
}

export function paintFlock(pen, gulls, t, {width, offset, speed, altitude, birds, size}) {
  const lead = ((offset + t * speed) % (width + 340)) - 40;
  FLOCK.slice(0, birds).forEach(([dx, dy, scale], i) => {
    const x = lead + dx * size + 8 * Math.sin(t * 0.71 + i * 5);
    const y = altitude + dy * size + 21 * Math.sin(0.23 * t + i * 0.12) + 6 * Math.sin(t * 1.6 + i);
    const frame = WINGBEAT[Math.floor(t * (8.5 + scale * 2) + i * 4) % WINGBEAT.length];
    const [sx, sy, sw, sh] = GULL_FRAMES[frame];
    const spread = size * scale * GULL_SCALES[frame];
    pen.drawImage(
      gulls,
      sx,
      sy,
      sw,
      sh,
      Math.round(x - (sw * spread) / 2),
      Math.round(y - sh * spread * GULL_ANCHORS[frame]),
      Math.round(sw * spread),
      Math.round(sh * spread),
    );
  });
}

// The inverted hull, rippling in separate bands.
function paintReflection(pen, launch, t, width, height) {
  pen.save();
  pen.scale(1, -1);
  for (let row = 0; row < height; row += 4) {
    pen.globalAlpha = 0.52 * (1 - row / height);
    const shift = Math.round((3 + 0.14 * row) * Math.sin(row * 0.68 + t * 3));
    const source = Math.max(0, launch.height * (1 - (row + 4) / height));
    const band = (launch.height * 4) / height;
    pen.drawImage(launch, 0, source, launch.width, band, -width / 2 + shift, -row - 4, width, 4);
  }
  pen.restore();
}

// Two diverging ripples trail behind the stern.
function paintWake(pen, t, width) {
  for (let i = 0; i < 32; i++) {
    const life = (i / 32 + t * 0.32) % 1;
    pen.globalAlpha = (1 - life) * 0.65;
    pen.fillStyle = i % 3 === 0 ? '#ffd496' : '#ffb2b1';
    pen.fillRect(
      Math.round(-width * (0.32 + life * 0.86)),
      Math.round(1 + (i % 2 ? 1 : -1) * life * width * 0.09 + Math.sin(i * 8) * 3),
      Math.round(4 + life * 16),
      2,
    );
  }
  pen.globalAlpha = 1;
}

// Returned parcels riding home on the foredeck: two cartons and one on top,
// lit from above like the rest of the boat. Measured on the sprite.
const CARTONS = [
  [286, 50],
  [318, 50],
  [301, 26],
];

function paintCargo(pen, scale, width, height) {
  const block = (color, x, y, w, h) => {
    pen.fillStyle = color;
    pen.fillRect(
      Math.round(x * scale - width / 2),
      Math.round(y * scale - height + 1),
      Math.ceil(w * scale),
      Math.ceil(h * scale),
    );
  };
  for (const [x, y] of CARTONS) {
    block('#1b0b2a', x - 4, y - 4, 38, 32);
    block('#8c4a3e', x, y, 30, 24);
    block('#e89a5a', x, y, 30, 7);
    block('#f6654b', x + 12, y, 7, 24);
    block('#5a2a38', x, y + 18, 30, 6);
  }
}

export function paintLaunch(pen, launch, t, {centre, water, width, direction, cargo = false}) {
  const x = Math.round(centre);
  const height = Math.round((width * launch.height) / launch.width);
  pen.save();
  pen.translate(x, Math.round(water + 1.8 * Math.sin(t * 2.15 + centre * 0.01)));
  pen.scale(direction, 1);
  paintReflection(pen, launch, t, width, height);
  paintWake(pen, t, width);
  pen.drawImage(launch, -width / 2, -height + 1, width, height);
  if (cargo) paintCargo(pen, width / launch.width, width, height);
  pen.restore();
}
