// Touches shared by the illustrated scenes. Every scene draws in the pixel
// coordinates of its own artwork, so it lines up however CSS crops the picture.

export const TAU = 2 * Math.PI;

export function createBuffer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Lamps breathe: the artwork is added over itself, a little, around each one. */
export function paintLamps(pen, image, t, lamps) {
  pen.save();
  pen.globalCompositeOperation = 'lighter';
  lamps.forEach(([x, y, r], i) => {
    pen.globalAlpha = 0.07 + 0.085 * (1 + Math.sin(t * (1.3 + i * 0.21) + i * 4));
    pen.save();
    pen.beginPath();
    pen.arc(x, y, r, 0, TAU);
    pen.clip();
    pen.drawImage(image, x - r, y - r, 2 * r, 2 * r, x - r, y - r, 2 * r, 2 * r);
    pen.restore();
  });
  pen.restore();
}

/** Water: thin rows of the artwork slide sideways, more the closer they are. */
export function paintRipples(pen, image, t, {x, y, width, depth, sway}) {
  for (let row = 0; row < depth; row += 4) {
    const reach = sway * (0.3 + (0.7 * row) / depth);
    const shift = Math.round(reach * (Math.sin(row * 0.15 + t * 2) + 0.55 * Math.cos(row * 0.39 - t * 2.6)));
    pen.drawImage(image, x, y + row, width, 4, x + shift, y + row, width, 4);
  }
}

/**
 * Returns a painter that erases a rotor before it is redrawn: a patch of sky
 * blended from the colours either side, with the tower kept on top. Uses
 * drawImage only, so no pixels are ever read back.
 */
export function rotorSky(image, {left, top, right, bottom}, tower) {
  const width = right - left;
  const height = bottom - top;
  const tile = createBuffer(width, height);
  const pen = tile.getContext('2d');
  pen.imageSmoothingEnabled = false;
  pen.drawImage(image, left - 3, top, 3, height, 0, 0, width, height);
  for (let i = 0; i < width; i++) {
    pen.globalAlpha = i / (width - 1);
    pen.drawImage(image, right + (i % 3), top, 1, height, i, 0, 1, height);
  }
  pen.globalAlpha = 1;
  pen.translate(-left, -top);
  pen.beginPath();
  for (const [x, y] of tower) pen.lineTo(x, y);
  pen.closePath();
  pen.clip();
  pen.drawImage(image, 0, 0);
  return target => target.drawImage(tile, left, top);
}
