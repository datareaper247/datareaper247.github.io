// The road here: a launch sails the route as it is read and each stop it passes
// lights up. Pausing moors it where it is; someone who prefers no motion finds
// it already arrived.
import {isStill, onMotionChange} from './motion.js';

const stacked = matchMedia('(max-width: 760px)'); // the route runs downwards

export function voyage() {
  const route = document.querySelector('.voyage');
  const boat = route?.querySelector('img');
  if (!boat) return;
  const section = route.closest('section');
  const stops = [...document.querySelectorAll('.journey li')];
  let progress = null;
  let passed = [];

  function sail() {
    if (!isStill()) {
      const box = section.getBoundingClientRect();
      progress = Math.min(1, Math.max(0, (innerHeight * 0.9 - box.top) / (box.height * 0.9)));
      passed = stops.map((stop, i) =>
        stacked.matches
          ? stop.getBoundingClientRect().top < innerHeight * 0.65
          : progress >= i / stops.length,
      );
    } else if (progress === null) {
      progress = 1;
      passed = stops.map(() => true);
    }
    boat.style.setProperty('--sail', `${(route.clientWidth - boat.offsetWidth) * progress}px`);
    stops.forEach((stop, i) => stop.classList.toggle('passed', passed[i]));
  }

  addEventListener('scroll', sail, {passive: true});
  addEventListener('resize', sail);
  onMotionChange(sail);
  sail();
}
