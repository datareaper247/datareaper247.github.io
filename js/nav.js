// Both pages' navigation: the phone menu, and one section spy that marks where
// the reader is in the header, in the work page's indexes and in its phone line.
import {isStill, onMotionChange} from './motion.js';
import {currentAt} from './spy.js';

const menu = document.querySelector('#menu');
const nav = document.querySelector('#sections');

// The part of the viewport, from the top, that a heading has to reach.
const LINE = 0.3;

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('visible', open);
}

// Choosing a section closes the menu and moves focus to it.
function followInPageLink(event) {
  const link = event.target.closest('a');
  if (!link?.hash || link.pathname !== location.pathname || !nav.classList.contains('visible')) return;
  const target = document.querySelector(link.hash);
  if (!target) return;
  showMenu(false);
  target.tabIndex = -1;
  target.focus({preventScroll: true});
  target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once: true});
}

function setUpMenu() {
  menu.addEventListener('click', () => showMenu(!nav.classList.contains('visible')));
  nav.addEventListener('click', followInPageLink);
  // A window widened past the menu's breakpoint leaves the menu closed, so that
  // it does not reappear open when the window narrows again.
  addEventListener('resize', () => getComputedStyle(menu).display === 'none' && showMenu(false));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) showMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('header')) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !nav.classList.contains('visible')) return;
    showMenu(false);
    menu.focus();
  });
}

// The element a header link stands for on this page. A link to another page can
// still name a section here with data-section.
function headerTarget(link) {
  if (link.dataset.section) return document.getElementById(link.dataset.section);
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
    return sorted[currentAt(tops, innerHeight * LINE, foot)] ?? null;
  };
}

function headerSpy() {
  const links = [...document.querySelectorAll('header nav a')];
  const targets = new Map(links.map(link => [link, headerTarget(link)]).filter(([, target]) => target));
  if (!targets.size) return () => {};
  const read = reader([...targets.values()]);
  // The link that names the page itself gives way to a section within it, so
  // that only one link is ever underlined.
  const page = links.find(link => link.getAttribute('aria-current') === 'page');
  return () => {
    const current = read();
    for (const [link, target] of targets) mark(link, target === current);
    if (!page) return;
    if (current) page.removeAttribute('aria-current');
    else page.setAttribute('aria-current', 'page');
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
  const story = target.closest('.story')?.querySelector('h4');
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
  if (menu && nav) setUpMenu();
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
