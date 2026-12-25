// The hero after dark. The painting is a sunset, so at night it is graded: the
// sun and its reflection give way to moonlight, the whole town is darkened and
// cooled, and the lamps and windows stay lit.
import {createBuffer, TAU} from './effects.js';

/** How much light and colour are left after dark. */
const LIGHT = 'rgb(138,146,190)';
const DRAINED = 0.3;

// The sun on the painting: the sky to either side of it is stretched across it.
const SUN = {left: 978, right: 1152, top: 286, bottom: 428, roofs: 398};
// The column of water that carries its reflection.
const REFLECTION = {left: 930, right: 1210, top: 646};

/** A darkened, cooled copy of a picture or sprite, transparency kept. */
export function grade(source) {
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  const canvas = createBuffer(width, height);
  const pen = canvas.getContext('2d');
  pen.drawImage(source, 0, 0);
  pen.globalCompositeOperation = 'saturation';
  pen.globalAlpha = DRAINED;
  pen.fillStyle = '#808080';
  pen.fillRect(0, 0, width, height);
  pen.globalAlpha = 1;
  pen.globalCompositeOperation = 'multiply';
  pen.fillStyle = LIGHT;
  pen.fillRect(0, 0, width, height);
  pen.globalCompositeOperation = 'destination-in';
  pen.drawImage(source, 0, 0);
  pen.globalCompositeOperation = 'source-over';
  return canvas;
}

// Row by row, the sky on the left of the sun fades into the sky on its right,
// so the clouds carry across. The far roofs below are borrowed from beside it.
function withoutSun(image) {
  const canvas = createBuffer(image.width, image.height);
  const pen = canvas.getContext('2d');
  pen.drawImage(image, 0, 0);
  const {left, right, top, bottom, roofs} = SUN;
  const width = right - left;
  const patch = createBuffer(width, bottom - top);
  const brush = patch.getContext('2d');
  brush.drawImage(image, left - 1, top, 1, bottom - top, 0, 0, width, bottom - top);
  for (let i = 0; i < width; i += 2) {
    brush.globalAlpha = i / width;
    brush.drawImage(image, right, top, 1, bottom - top, i, 0, 2, bottom - top);
  }
  brush.globalAlpha = 1;
  const tile = 58;
  for (let i = 0; i < width; i += tile) {
    const part = Math.min(tile, width - i);
    brush.drawImage(image, right, roofs, part, bottom - roofs, i, roofs - top, part, bottom - roofs);
  }
  pen.drawImage(patch, left, top);
  return canvas;
}

// The orange path on the water takes the moon's colour instead, fading out at
// its edges so that no seam shows.
function moonlitWater(canvas) {
  const pen = canvas.getContext('2d');
  const {left, right, top} = REFLECTION;
  const across = colour => {
    const fade = pen.createLinearGradient(left, 0, right, 0);
    fade.addColorStop(0, `rgba(${colour},0)`);
    fade.addColorStop(0.3, `rgba(${colour},1)`);
    fade.addColorStop(0.7, `rgba(${colour},1)`);
    fade.addColorStop(1, `rgba(${colour},0)`);
    return fade;
  };
  pen.save();
  pen.globalCompositeOperation = 'color';
  pen.fillStyle = across('112,128,200');
  pen.fillRect(left, top, right - left, canvas.height - top);
  pen.globalCompositeOperation = 'multiply';
  pen.globalAlpha = 0.45;
  pen.fillStyle = across('70,70,130');
  pen.fillRect(left, top, right - left, canvas.height - top);
  pen.restore();
}

/**
 * The night version of the hero painting. `lit` lists what keeps its own light:
 * [x, y, width, height], with a fifth, true entry for a round patch.
 */
export function nightArt(image, lit) {
  const canvas = grade(withoutSun(image));
  moonlitWater(canvas);
  const pen = canvas.getContext('2d');
  pen.save();
  pen.beginPath();
  for (const [x, y, width, height, round] of lit) {
    if (round) pen.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, TAU);
    else pen.rect(x, y, width, height);
    pen.closePath();
  }
  pen.clip();
  pen.drawImage(image, 0, 0);
  pen.restore();
  return canvas;
}
