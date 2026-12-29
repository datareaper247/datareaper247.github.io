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
function reader(targets, offset = Infinity) {
  const sorted = [...new Set(targets)].sort(byPosition);
  return () => {
    const foot = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const tops = sorted.map(target => target.getBoundingClientRect().top);
    const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const line = Math.max(inset + 1, Math.min(innerHeight * LINE, inset + offset));
    return sorted[currentAt(tops, line, foot)] ?? null;
  };
}

function headerSpy() {
  const links = [...document.querySelectorAll('#sections a')];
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

// A compact story stays a native disclosure. Follow bookmarks, a repeated
// click on the same fragment, and history navigation into its full text.
function revealStory(id) {
  const target = document.getElementById(id);
  if (target?.matches('.compact')) target.querySelector('details').open = true;
}

function storySpy() {
  const links = [...document.querySelectorAll('.index a[href^="#"], .index-line a[href^="#"]')];
  const targetOf = link => document.getElementById(link.hash.slice(1));
  const targets = links.map(targetOf).filter(Boolean);
  if (!targets.length) return () => {};
  const line = document.querySelector('.index-line');
  const summary = line?.querySelector('summary');
  const resting = summary?.textContent;
  // A collapsed story may be only one heading tall. Read just below the sticky
  // navigation so a jump to one heading never highlights the next story.
  const read = reader(targets, 48);
  const labels = new Map(links.map(link => [targetOf(link), link.textContent.trim()]));
  let shown;
  const followHash = () => revealStory(location.hash.slice(1));
  followHash();
  addEventListener('hashchange', followHash);
  line?.classList.add('ready');
  line?.addEventListener('keydown', event => {
    if (event.key === 'Escape' && line.open) {
      line.open = false;
      summary.focus();
    }
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    const target = targetOf(link);
    if (!target) return;
    revealStory(target.id);
    if (line?.contains(link)) {
      line.open = false;
      const focus = target.querySelector(':scope.compact > details > summary') ?? target;
      if (focus === target) {
        target.tabIndex = -1;
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once: true});
      }
      // Native fragment navigation resets focus after this click handler.
      requestAnimationFrame(() => focus.focus({preventScroll: true}));
    }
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
    if (summary) {
      const prefix = current?.dataset.context;
      const label = labels.get(current) ?? resting;
      summary.textContent = prefix ? `${prefix}: ${label}` : label;
    }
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
