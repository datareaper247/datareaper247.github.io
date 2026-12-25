// Both pages share one section spy that marks where
// the reader is in the header, in the work page's indexes and in its phone line.
import {isStill, onMotionChange} from './motion.js';
import {currentAt} from './spy.js';

const LINE = 0.3;

// Highlight only links to sections on this page.
function headerTarget(link) {
  if (!link.hash || link.pathname !== location.pathname) return null;
  return document.getElementById(link.hash.slice(1));
}

const byPosition = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

function mark(link, on) {
  if (on) link.setAttribute('aria-current', 'location');
  else link.removeAttribute('aria-current');
}

/** Returns a function giving the current one of `targets`, or null. */
function reader(targets) {
  const sorted = [...new Set(targets)].sort(byPosition);
  return () => {
    const foot = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const tops = sorted.map(target => target.getBoundingClientRect().top);
    const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return sorted[currentAt(tops, Math.max(inset + 1, innerHeight * LINE), foot)] ?? null;
  };
}

function headerSpy() {
  const links = [...document.querySelectorAll('header nav a')];
  const targets = new Map(links.map(link => [link, headerTarget(link)]).filter(([, target]) => target));
  if (!targets.size) return () => {};
  const read = reader([...targets.values()]);
  return () => {
    const current = read();
    for (const [link, target] of targets) mark(link, target === current);
  };
}

// The launch moors level beside the current story: --dock is that link's middle,
// measured down the index. Only the index's own scrolling follows it.
function moor(index, link) {
  const launch = index.querySelector('.waterway img');
  if (launch) launch.style.transition = isStill() ? 'none' : '';
  const top = link.getBoundingClientRect().top - index.getBoundingClientRect().top + index.scrollTop;
  index.style.setProperty('--dock', `${Math.round(top + link.offsetHeight / 2)}px`);
  // Stay at the first item for as long as the current one is in view from there.
  index.scrollTop = Math.max(0, top + link.offsetHeight + 8 - index.clientHeight);
}

// The phone's line says the squad and the story: "First Mile squad: Billing".
function lineText(target) {
  const story = target.closest('.story, .toy')?.querySelector('h4');
  const squad = target.closest('.squad')?.querySelector('h3');
  if (story && squad) return `${squad.textContent}: ${story.textContent}`;
  return (squad ?? target.querySelector('h2') ?? target).textContent.trim();
}

function storySpy() {
  const links = [...document.querySelectorAll('.index a[href^="#"], .index-line a[href^="#"]')];
  const targetOf = link => document.getElementById(link.hash.slice(1));
  const targets = links.map(targetOf).filter(Boolean);
  if (!targets.length) return () => {};
  const line = document.querySelector('.index-line');
  const summary = line?.querySelector('summary');
  const resting = summary?.textContent;
  const read = reader(targets);
  let shown;
  line?.addEventListener('click', event => {
    if (event.target.closest('a')) line.open = false;
  });
  return (moved = false) => {
    const current = read();
    if (current === shown && !moved) return;
    shown = current;
    if (!current) for (const index of document.querySelectorAll('.index')) index.scrollTop = 0;
    for (const link of links) {
      const on = current !== null && targetOf(link) === current;
      mark(link, on);
      const index = link.closest('.index');
      if (on && index) moor(index, link);
    }
    if (summary) summary.textContent = current ? lineText(current) : resting;
  };
}

export function navigation() {
  const header = headerSpy();
  const stories = storySpy();
  const update = () => {
    header();
    stories();
  };
  addEventListener('scroll', update, {passive: true});
  addEventListener('resize', () => {
    header();
    stories(true);
  });
  onMotionChange(() => stories(true));
  document.fonts?.ready.then(() => stories(true));
  update();
}
