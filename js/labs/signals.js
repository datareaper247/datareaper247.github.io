// What each sensor's reading looks like on the dashboard, kept free of the DOM
// so that it can be tested. Water, air and nutrients change slowly, so a
// reading eases in from the baseline and then holds, with a little noise.

const jitter = t => 0.6 * Math.sin(t * 41) + 0.4 * Math.sin(t * 97 + 1);
const ease = (t, seconds) => 1 - Math.exp(-Math.max(0, t) / seconds);

// Seconds the water level takes to fall before the tank is topped up.
const REFILL_EVERY = 6;

const SHAPES = {
  idle: t => 0.02 * jitter(t),
  // A steady value: only the electrode's fine noise.
  ph: t => 0.3 * ease(t, 0.4) + 0.045 * jitter(t * 1.7),
  // Water warms slowly.
  temperature: t => -0.35 * ease(t, 0.3) + 0.8 * ease(t, 4) + 0.015 * jitter(t),
  // A dose is a step that overshoots while it mixes, then settles.
  nutrients: t =>
    t < 0.6
      ? -0.25 * ease(t, 0.2)
      : 0.3 + 0.38 * Math.exp(-(t - 0.6) * 1.1) * Math.cos((t - 0.6) * 4) + 0.015 * jitter(t),
  // The level creeps down as plants drink, then jumps back when refilled.
  water: t => 0.55 - (0.95 * (Math.max(0, t) % REFILL_EVERY)) / REFILL_EVERY + 0.025 * jitter(t),
};

/** The reading, from -1 to 1, `t` seconds after the sensor was chosen. */
export const reading = (kind, t) => SHAPES[kind](t);
