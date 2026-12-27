// One editable byte. Bit 7 is the top petal, then read clockwise.
// In this rendering, the gap following a long tap is twice the short gap.
export const START = 0b01010101;
export const LENGTH = 8;
export const UNIT = 0.235;
export const flip = (pattern, i) => pattern ^ (128 >> i);
export const long = (pattern, i) => Boolean(pattern & (128 >> i));

export function timeline(pattern) {
  let total = 0;
  const beats = Array.from({length: LENGTH}, (_, i) => {
    const start = total;
    total += long(pattern, i) ? 2 : 1;
    return start;
  });
  return {beats, total};
}
