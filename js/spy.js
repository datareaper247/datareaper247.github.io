// Which part of a page is being read, kept free of the DOM so that it can be
// tested.

/**
 * The index of the section being read: the last whose top has passed `line`, in
 * viewport pixels. At the foot of the page it is the last one, which may be too
 * short ever to reach the line. Before the first, -1.
 */
export function currentAt(tops, line, atFoot = false) {
  if (atFoot && tops.length) return tops.length - 1;
  let current = -1;
  tops.forEach((top, i) => {
    if (top <= line) current = i;
  });
  return current;
}
