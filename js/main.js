// Navigation is independent of every illustration and gallery.
import {navigation} from './nav.js';

navigation();

// Paper has no disclosure controls. Open the projects and work details for
// printing, then restore just those that were closed before print preview.
if (document.querySelector('main details')) {
  const openedForPrint = new Set();
  addEventListener('beforeprint', () => {
    for (const item of document.querySelectorAll('main details:not(.index-line, [open])')) {
      openedForPrint.add(item);
      item.open = true;
    }
  });
  addEventListener('afterprint', () => {
    for (const item of openedForPrint) item.open = false;
    openedForPrint.clear();
  });
}

async function enhance(load) {
  try {
    await load();
  } catch (error) {
    // The static artwork, links and text remain usable.
    console.warn('An optional exhibit could not start.', error);
  }
}

if (document.querySelector('#clock')) enhance(async () => (await import('./clock.js')).townClock());
if (document.querySelector('#gallery')) enhance(async () => (await import('./gallery.js')).gallery());
enhance(async () => (await import('./scenes.js')).scenes());

// Prepare drawings shortly before they enter view. Keyboard navigation can
// jump over entire sections, so start the remaining controls on first Tab.
const pending = new Map();
const observer =
  'IntersectionObserver' in window &&
  new IntersectionObserver(
    entries => {
      for (const entry of entries) if (entry.isIntersecting) start(entry.target);
    },
    {rootMargin: '600px 0px'},
  );

function start(view) {
  const load = pending.get(view);
  if (!load) return;
  pending.delete(view);
  observer.unobserve(view);
  enhance(() => load(view));
}

function prepare(selector, load) {
  for (const view of document.querySelectorAll(selector)) {
    if (!observer) enhance(() => load(view));
    else {
      pending.set(view, load);
      observer.observe(view);
    }
  }
}

prepare('[data-lab="circuit"]', async view => (await import('./labs/circuit.js')).circuit(view));
prepare('[data-scene="garden"]', async view => (await import('./labs/garden.js')).garden(view));
prepare('[data-lab="loop"]', async view => (await import('./labs/loop.js')).loop(view));
// Reserve the controls before scrolling. A failed import leaves the compact static version.
const beatControls = document.querySelector('#rhythm .controls');
beatControls?.classList.add('pending');
prepare('[data-lab="rhythm"]', async view => {
  try {
    (await import('./labs/rhythm.js')).rhythm(view);
  } finally {
    beatControls?.classList.remove('pending');
  }
});
prepare('[data-toy="conveyor"]', async view => (await import('./conveyor.js')).conveyor(view));

function prepareForKeyboard(event) {
  if (event.key !== 'Tab') return;
  document.removeEventListener('keydown', prepareForKeyboard);
  for (const view of pending.keys()) start(view);
}
if (pending.size) document.addEventListener('keydown', prepareForKeyboard);
