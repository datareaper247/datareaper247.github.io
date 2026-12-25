// The illustrated scenes. Each is a picture with a canvas laid over it in the
// same coordinates; the picture alone stands in if anything fails to load.
import {animate} from './motion.js';
import {bengaluru, utrecht} from './scenes/cities.js';
import {night} from './scenes/night.js';
import {createBuffer} from './scenes/effects.js';
import {town} from './scenes/town.js';
import {lampSwitch, workbench} from './scenes/workbench.js';

// Keyed by the value of data-scene. The garden is drawn in code, in labs/.
const SCENES = {canal: town, rebound: utrecht, bengaluru, workbench, night};
// A picture that phones are sent a smaller copy of is brought back to the size
// its scene was measured on.
const MEASURED = {canal: [1774, 887]};
// Scenes with a control of their own.
const CONTROLS = {workbench: lampSwitch};
const phone = matchMedia('(max-width: 600px)');
const PHONE_WIDTH = 1120; // no more canvas pixels than a phone can show

function mount(element) {
  const create = SCENES[element.dataset.scene];
  const canvas = element.querySelector('canvas');
  const image = element.querySelector('img');
  const pen = canvas?.getContext('2d');
  if (!create || !pen || !image) return;

  let paint = null;
  let loading = false;
  let time = 0;
  let width = 0;
  let height = 0;

  function render() {
    if (!paint) return;
    pen.clearRect(0, 0, width, height);
    paint(time);
  }

  function size() {
    canvas.width = phone.matches ? Math.min(width, PHONE_WIDTH) : width;
    canvas.height = Math.round((height * canvas.width) / width);
    pen.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    pen.imageSmoothingQuality = 'high';
    render();
  }

  function artwork() {
    const measured = MEASURED[element.dataset.scene];
    if (!measured) return [image, image.naturalWidth, image.naturalHeight];
    const art = createBuffer(...measured);
    const brush = art.getContext('2d');
    brush.imageSmoothingEnabled = false;
    brush.drawImage(image, 0, 0, ...measured);
    return [art, ...measured];
  }

  // Deferred until the scene is first seen.
  async function load() {
    if (paint || loading) return;
    loading = true;
    try {
      await image.decode();
      const [art, artWidth, artHeight] = artwork();
      [width, height] = [artWidth, artHeight];
      paint = await create(pen, art, width, height);
      size();
    } catch (error) {
      paint = null;
      // The picture still stands, but a fault in a scene should be seen.
      console.warn(`The ${element.dataset.scene} scene could not be drawn.`, error);
    }
    loading = false;
  }

  animate(element, {
    show: load,
    step: dt => (time += dt),
    draw: render,
    fps: () => (phone.matches ? 20 : 25),
  });
  phone.addEventListener('change', () => paint && size());
  // A wider window may be sent the larger copy of the picture.
  image.addEventListener('load', () => {
    if (!paint) return;
    paint = null;
    load();
  });
  CONTROLS[element.dataset.scene]?.(element, async () => {
    await load();
    render();
  });
}

export function scenes() {
  if (!('IntersectionObserver' in window)) return;
  document.querySelectorAll('[data-scene]').forEach(mount);
}
