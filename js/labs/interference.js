// The physics of the double-slit drawing, kept free of the DOM so that it can be
// tested. Heights are screen rows measured from the centre of the screen.

/** Rows to the first dark edge of the single-slit envelope. */
export const ENVELOPE = 88;
/** Rows from one bright fringe to the next. */
export const FRINGE = 22;
/** Half the height of the screen, in rows. */
export const HALF_HEIGHT = 92;

/**
 * Fraunhofer intensity at height `y`, relative to the centre: a sinc squared
 * envelope from one slit's width and, with both slits open, cos squared fringes
 * from their separation.
 */
export function intensity(y, bothOpen) {
  const a = (Math.PI * y) / ENVELOPE;
  const envelope = a === 0 ? 1 : (Math.sin(a) / a) ** 2;
  return bothOpen ? envelope * Math.cos((Math.PI * y) / FRINGE) ** 2 : envelope;
}

/**
 * The height where one particle lands. Rejection sampling, so it follows
 * `intensity` exactly, restricted to the screen.
 */
export function landing(bothOpen, random = Math.random) {
  for (;;) {
    const y = (random() * 2 - 1) * HALF_HEIGHT;
    if (random() < intensity(y, bothOpen)) return y;
  }
}
