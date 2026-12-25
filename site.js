const menu = document.querySelector('#menu');
const nav = document.querySelector('nav');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('visible', open);
}

menu.hidden = false;
document.documentElement.classList.add('js');
menu.addEventListener('click', () => showMenu(!nav.classList.contains('visible')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('visible')) {
    showMenu(false);
    menu.focus();
  }
});
nav.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || !nav.classList.contains('visible')) return;
  const target = document.querySelector(link.hash);
  if (!target) return;
  showMenu(false);
  target.tabIndex = -1;
  target.focus({preventScroll:true});
  target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once:true});
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('header')) showMenu(false);
});

const expand = document.querySelector('#expand');
const topics = [...document.querySelectorAll('#experience details')];
function syncExpand() {
  const allOpen = topics.every(job => job.open);
  expand.classList.toggle('all', allOpen);
  expand.querySelector('span').textContent = allOpen ? 'Collapse all' : 'Expand all';
}
topics.forEach(job => job.addEventListener('toggle', syncExpand));
expand.addEventListener('click', () => {
  const open = topics.some(job => !job.open);
  topics.forEach(job => job.open = open);
  syncExpand();
});
syncExpand();
expand.hidden = false;

// All technologies remain in the document for printing and offline reading.
const tools = document.querySelector('#tools');
const list = document.querySelector('#skills-list');
function showTools(all) {
  list.classList.toggle('compact', !all);
  tools.setAttribute('aria-expanded', String(all));
  tools.querySelector('span').textContent = all ? 'Fewer tools' : 'All tools';
}
tools.addEventListener('click', () => showTools(list.classList.contains('compact')));
showTools(false);
tools.hidden = false;

// Jump straight from a skill to the related work, even from a shared URL.
function revealTopic(hash) {
  const item = document.getElementById(hash.slice(1));
  const topic = item?.closest('.topics details');
  if (!topic) return;
  topic.open = true;
  const destination = item === topic ? topic.querySelector('summary') : item;
  destination.focus({preventScroll:true});
}
document.querySelectorAll('.example a').forEach(link => {
  link.addEventListener('click', event => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) requestAnimationFrame(() => revealTopic(link.hash));
  });
});
window.addEventListener('hashchange', () => revealTopic(location.hash));
revealTopic(location.hash);
const entryHash = location.hash;
const entry = document.getElementById(entryHash.slice(1));
if (entry?.closest('.topics details')) {
  window.addEventListener('pageshow', async event => {
    if (event.persisted) return;
    await document.fonts.ready;
    requestAnimationFrame(() => {
      if (location.hash !== entryHash || !entry.closest('details').open) return;
      const top = entry.getBoundingClientRect().top;
      if (top < document.querySelector('header').getBoundingClientRect().bottom || top > innerHeight * 0.6) {
        entry.scrollIntoView({block:'start', behavior:'instant'});
      }
    });
  }, {once:true});
}

// Older browsers hide closed disclosures when printing.
let collapsed = [];
window.addEventListener('beforeprint', () => {
  collapsed = topics.filter(job => !job.open);
  collapsed.forEach(job => job.open = true);
});
window.addEventListener('afterprint', () => {
  collapsed.forEach(job => job.open = false);
  collapsed = [];
});

// The full-size links also work without the dialog or JavaScript.
const gallery = document.querySelector('#gallery');
if (typeof gallery.showModal === 'function') {
  const screen = gallery.querySelector('#current');
  const stage = gallery.querySelector('.stage');
  const zoom = gallery.querySelector('.zoom');
  const status = gallery.querySelector('#image-status');
  const overview = gallery.querySelector('.overview');
  const index = gallery.querySelector('#screen-list');
  const controls = gallery.querySelector('.controls');
  const chapters = gallery.querySelector('.chapters');
  const chapterName = gallery.querySelector('#slide-chapter');
  let opener;
  let shots = [];
  let slide = 0;
  let generation = 0;
  let start;

  function setZoom(on) {
    stage.classList.toggle('zoomed', on);
    if (on) {
      stage.tabIndex = 0;
      stage.focus({preventScroll: true});
    } else {
      if (document.activeElement === stage) zoom.focus({preventScroll: true});
      stage.removeAttribute('tabindex');
    }
    zoom.title = on ? 'Zoom out' : 'Zoom in';
    zoom.setAttribute('aria-label', zoom.title);
    stage.scrollTo(0, 0);
  }
  function toggleZoom() {
    if (!screen.hidden) setZoom(!stage.classList.contains('zoomed'));
  }
  zoom.addEventListener('click', toggleZoom);
  screen.addEventListener('click', toggleZoom);

  // The card shortcuts and the in-viewer chapter list share the same starting slides.
  function setChapters() {
    chapters.replaceChildren();
    const portrait = shots.every(link => link.dataset.layout !== 'landscape');
    gallery.classList.toggle('portrait', portrait);
    chapters.hidden = !portrait;
    if (!portrait) return;
    const starts = shots.map((link, i) => link.dataset.jump ? i : -1).filter(i => i >= 0);
    starts.forEach((start, position) => {
      const stop = starts[position + 1] ?? shots.length;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.start = start;
      const thumbnail = new Image();
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.src = shots[start].href;
      thumbnail.addEventListener('error', () => thumbnail.hidden = true);
      const label = document.createElement('span');
      label.textContent = shots[start].dataset.jump;
      const range = document.createElement('small');
      range.textContent = start + 1 === stop ? stop : (start + 1) + '–' + stop;
      button.append(thumbnail, label, range);
      button.addEventListener('click', () => display(start));
      chapters.append(button);
    });
  }

  function showIndex(open) {
    const label = open ? 'Single view' : 'All screens';
    gallery.querySelector('#count').textContent = open ? shots.length + ' screens' : (slide + 1) + ' / ' + shots.length;
    overview.setAttribute('aria-expanded', String(open));
    overview.setAttribute('aria-label', label);
    overview.title = label;
    overview.querySelector('span').textContent = label;
    stage.hidden = controls.hidden = zoom.hidden = open;
    index.hidden = !open;
    if (!open) return;
    setZoom(false);
    if (!index.childElementCount) {
      // Only fetch the other images when the visitor asks for the overview.
      shots.forEach((link, i) => {
        const button = document.createElement('button');
        const image = new Image();
        image.loading = 'lazy';
        image.alt = '';
        if (link.dataset.layout === 'landscape') image.className = 'landscape';
        image.src = link.href;
        image.addEventListener('error', () => image.hidden = true);
        const title = document.createElement('span');
        title.textContent = link.textContent;
        button.append(image, title);
        button.addEventListener('click', () => {
          showIndex(false);
          display(i);
          overview.focus();
        });
        index.append(button);
      });
    }
    [...index.children].forEach((item, i) => {
      if (i === slide) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    index.children[slide].focus({preventScroll: true});
    index.children[slide].scrollIntoView({block: 'nearest', behavior: 'instant'});
  }
  overview.addEventListener('click', () => showIndex(index.hidden));

  async function display(next) {
    slide = (next + shots.length) % shots.length;
    const current = [...chapters.children].reverse().find(button => Number(button.dataset.start) <= slide);
    for (const button of chapters.children) {
      if (button === current) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }
    chapterName.textContent = current ? shots[current.dataset.start].dataset.jump : '';
    setZoom(false);
    const link = shots[slide];
    const request = ++generation;
    screen.hidden = true;
    zoom.setAttribute('aria-disabled', 'true');
    status.textContent = 'Loading screen…';
    screen.src = link.href;
    screen.alt = link.textContent;
    gallery.querySelector('#count').textContent = (slide + 1) + ' / ' + shots.length;
    gallery.querySelector('#slide-name').textContent = link.textContent;
    gallery.querySelector('#slide-copy').textContent = link.dataset.caption;
    gallery.querySelector('#slide-source').textContent = link.dataset.source;
    try {
      await screen.decode();
      if (request !== generation) return;
      status.textContent = '';
      screen.hidden = false;
      zoom.removeAttribute('aria-disabled');
    } catch {
      if (request === generation) status.textContent = 'This image couldn’t load. The other screens are still available.';
    }
  }

  for (const project of document.querySelectorAll('.feature')) {
    const links = [...project.querySelectorAll('.shots a')];
    const shortcuts = project.querySelector('.shortcuts');
    const name = project.querySelector('h3').textContent;
    links.forEach((link, i) => {
      if (!link.dataset.jump) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = link.dataset.jump;
      button.dataset.slide = i;
      button.setAttribute('aria-label', link.dataset.jump + ' in ' + name);
      shortcuts.append(button);
    });
    for (const trigger of project.querySelectorAll('.art,.view,.shortcuts button')) {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.addEventListener('click', event => {
        if (trigger.tagName === 'A' && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
        event.preventDefault();
        gallery.querySelector('#gallery-name').textContent = name;
        opener = trigger;
        shots = links;
        slide = 0;
        setChapters();
        index.replaceChildren();
        showIndex(false);
        display(Number(trigger.dataset.slide || 0));
        gallery.showModal();
        if (trigger.classList.contains('view')) showIndex(true);
      });
    }
    project.querySelector('.view').hidden = false;
    project.querySelector('.shots').hidden = true;
    shortcuts.hidden = false;
  }
  gallery.addEventListener('close', () => {
    if (gallery.open) return;
    generation++;
    index.replaceChildren();
    chapters.replaceChildren();
    opener?.focus({preventScroll: true});
    start = null;
  });
  gallery.querySelector('.close').addEventListener('click', () => gallery.close());
  gallery.querySelector('.previous').addEventListener('click', () => display(slide - 1));
  gallery.querySelector('.next').addEventListener('click', () => display(slide + 1));
  // WebKit can move focus to the body after a pointer click inside a modal.
  document.addEventListener('keydown', event => {
    if (!gallery.open) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!index.hidden || stage.classList.contains('zoomed') && document.activeElement === stage) return;
    const target = { ArrowLeft: slide - 1, ArrowRight: slide + 1, Home: 0, End: shots.length - 1 };
    if (Object.hasOwn(target, event.key)) {
      event.preventDefault();
      display(target[event.key]);
    }
  });
  gallery.addEventListener('click', event => {
    if (event.target === gallery) gallery.close();
  });
  stage.addEventListener('touchstart', event => {
    start = !stage.classList.contains('zoomed') && event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  stage.addEventListener('touchcancel', () => { start = null; }, {passive: true});
  stage.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) display(slide + (dx > 0 ? -1 : 1));
    start = null;
  }, {passive: true});
}
