// The one place that decides whether anything moves. A drawing stops when the
// visitor pauses it or prefers reduced motion, when the tab is hidden, when the
// image viewer is open and while it is off screen. Stopping keeps the frame that
// is showing. All drawings share one clock.

const KEY = 'still';
const toggles = document.querySelectorAll('button.motion-toggle');
const gallery = document.querySelector('#gallery');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const listeners = new Set();
const drawings = new Set();
let frameRequest = 0;

// The visitor's own choice lasts for the visit, across both pages. Storage can
// be refused, and then the preference of the system decides on each page.
function stored() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function store(value) {
  try {
    sessionStorage.setItem(KEY, value);
  } catch {
    // The choice still holds on this page.
  }
}

const preferred = () => (stored() ?? String(reduce.matches)) === 'true';
let still = preferred();

/** True when the visitor wants still pictures. */
export const isStill = () => still;

/** Calls `listener` whenever something that affects motion changes. */
export function onMotionChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Runs a drawing while it is on screen.
 *   show()    it has scrolled into view
 *   step(dt)  advance by dt seconds; only called while motion is allowed
 *   draw()    paint the current state, moving or still
 * `maxElapsed` limits catch-up after a slow frame, in seconds of visible time.
 * `fps` may be a function, for drawings that slow down on small screens.
 */
export function animate(element, {show, step, draw, fps = 30, maxElapsed = 0.1}) {
  const drawing = {element, show, step, draw, fps, maxElapsed, visible: false, last: 0};
  drawings.add(drawing);
  if (observer) observer.observe(element);
  else {
    reveal(drawing, true);
    schedule();
  }
  return {redraw: () => drawing.draw()};
}

const observer =
  'IntersectionObserver' in window &&
  new IntersectionObserver(entries => {
    for (const entry of entries) {
      for (const drawing of drawings) {
        if (drawing.element === entry.target) reveal(drawing, entry.isIntersecting);
      }
    }
    schedule();
  });

function reveal(drawing, visible) {
  drawing.visible = visible;
  if (!visible) return;
  drawing.show?.();
  drawing.draw();
}

const mayRun = () => !still && !document.hidden && !gallery?.open;

function frame(now) {
  frameRequest = requestAnimationFrame(frame);
  for (const drawing of drawings) {
    if (!drawing.visible) continue;
    const fps = typeof drawing.fps === 'function' ? drawing.fps() : drawing.fps;
    const elapsed = now - drawing.last;
    // The 1ms of slack keeps a 30fps drawing on every second 60Hz frame.
    if (drawing.last && elapsed < 1000 / fps - 1) continue;
    // Timed interactions can catch up without skipping intermediate events.
    // Decorative drawings still advance at most 100ms per frame.
    const dt = drawing.last ? Math.min(drawing.maxElapsed, elapsed / 1000) : 0;
    drawing.last = now;
    const steps = Math.max(1, Math.ceil(dt / 0.1));
    for (let i = 0; i < steps; i++) drawing.step(dt / steps);
    drawing.draw();
  }
}

function schedule() {
  cancelAnimationFrame(frameRequest);
  for (const drawing of drawings) drawing.last = 0;
  if (mayRun() && [...drawings].some(drawing => drawing.visible)) frameRequest = requestAnimationFrame(frame);
}

function showToggles() {
  // Animations written in CSS run only under this class, so the button stops them too.
  document.documentElement.classList.toggle('moving', !still);
  for (const toggle of toggles) {
    toggle.hidden = false;
    toggle.setAttribute('aria-pressed', String(still));
  }
}

function changed() {
  showToggles();
  for (const listener of listeners) listener();
  for (const drawing of drawings) if (drawing.visible) drawing.draw();
  schedule();
}

function setStill(value) {
  still = value;
  changed();
}

for (const toggle of toggles) {
  toggle.addEventListener('click', () => {
    store(String(!still));
    setStill(!still);
  });
}
showToggles();
reduce.addEventListener('change', () => {
  store(String(reduce.matches));
  setStill(reduce.matches);
});
// A page restored by Back must follow a choice made on the other page.
addEventListener('pageshow', event => event.persisted && setStill(preferred()));
document.addEventListener('visibilitychange', changed);
if (gallery) new MutationObserver(changed).observe(gallery, {attributes: true, attributeFilter: ['open']});
