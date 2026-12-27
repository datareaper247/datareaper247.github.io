// The screen viewer. An exhibit lists its screens as links in `.shots`, which
// work on their own; with JavaScript its `.gallery-open` control shows them in
// the dialog, one at a time or all together.

const dialog = document.querySelector('#gallery');

export function gallery() {
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const viewer = createViewer();
  for (const exhibit of document.querySelectorAll('.exhibit')) setUpExhibit(exhibit, viewer);
}

function setUpExhibit(exhibit, viewer) {
  const list = exhibit.querySelector('.shots');
  const triggers = exhibit.querySelectorAll('.gallery-open');
  if (!list || !triggers.length) return;
  const links = [...list.querySelectorAll('a')];
  const name = exhibit.querySelector('h4')?.textContent ?? '';
  const button = [...triggers].find(item => item.tagName === 'BUTTON');
  if (!button || !links.length) return;
  for (const trigger of triggers) {
    // Each picture opens the slide its link points to. The button opens the grid
    // and is the keyboard return target even when the picture was clicked.
    const start = trigger === button ? 0 : links.findIndex(link => link.href === trigger.href);
    if (start < 0) continue;
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      // A link opened in a new tab keeps behaving as a link.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      viewer.open({name, links, trigger: button, start, overview: trigger === button});
    });
    trigger.hidden = false;
    const controls = trigger.closest('.controls');
    if (controls) controls.hidden = false;
  }
  // The rhythm and biography links open the specific atlas screen they describe.
  if (exhibit.id === 'brahmanda') {
    for (const link of document.querySelectorAll('a[data-atlas]')) {
      const start = links.findIndex(item => item.href === link.href);
      if (start < 0) continue;
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        viewer.open({name, links, trigger: link, start, overview: false});
      });
    }
  }
  list.hidden = true;
}

function createViewer() {
  const find = selector => dialog.querySelector(selector);
  const screen = find('#current');
  const stage = find('.stage');
  const zoom = find('.zoom');
  const overview = find('.overview');
  const index = find('#screen-list');
  const controls = find('.controls');
  const chapters = find('.chapters');
  let shots = [];
  let slide = 0;
  let request = 0; // lets a slow image be overtaken
  let opener;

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

  const toggleZoom = () => {
    if (!screen.hidden) setZoom(!stage.classList.contains('zoomed'));
  };

  function preview(link) {
    const image = new Image();
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => (image.hidden = true));
    image.src = link.href.replace('/screens/', '/screens/thumb/');
    return image;
  }

  function button(onClick, ...children) {
    const element = document.createElement('button');
    element.type = 'button';
    element.append(...children);
    element.addEventListener('click', onClick);
    return element;
  }

  const text = (tag, content) => Object.assign(document.createElement(tag), {textContent: content});

  // Phone screens come in chapters, each starting at a slide that names one.
  function buildChapters() {
    chapters.replaceChildren();
    const portrait = shots.every(link => link.dataset.layout !== 'landscape');
    dialog.classList.toggle('portrait', portrait);
    chapters.hidden = !portrait;
    if (!portrait) return;
    const starts = shots.flatMap((link, i) => (link.dataset.jump ? [i] : []));
    starts.forEach((start, position) => {
      const stop = starts[position + 1] ?? shots.length;
      const range = start + 1 === stop ? stop : `${start + 1}–${stop}`;
      const chapter = button(() => display(start), preview(shots[start]));
      chapter.append(text('span', shots[start].dataset.jump), text('small', range));
      chapter.dataset.start = start;
      chapters.append(chapter);
    });
  }

  function buildIndex() {
    shots.forEach((link, i) => {
      const image = preview(link);
      if (link.dataset.layout === 'landscape') image.className = 'landscape';
      const choose = () => {
        showIndex(false, i);
        overview.focus();
      };
      index.append(button(choose, image, text('span', link.textContent)));
    });
  }

  function showCount() {
    find('#count').textContent = index.hidden ? `${slide + 1} / ${shots.length}` : `${shots.length} screens`;
  }

  function showIndex(open, selected = slide) {
    const label = open ? 'Single view' : 'All screens';
    overview.setAttribute('aria-expanded', String(open));
    overview.setAttribute('aria-label', label);
    overview.title = label;
    overview.querySelector('span').textContent = label;
    stage.hidden = controls.hidden = zoom.hidden = open;
    index.hidden = !open;
    if (!open) {
      display(selected);
      return;
    }
    showCount();
    setZoom(false);
    // The other images are only fetched when the overview is asked for.
    if (!index.childElementCount) buildIndex();
    for (const item of index.children) item.removeAttribute('aria-current');
    index.children[slide].setAttribute('aria-current', 'true');
    index.children[slide].focus({preventScroll: true});
    index.children[slide].scrollIntoView({block: 'nearest', behavior: 'instant'});
  }

  function markChapter() {
    const current = [...chapters.children].reverse().find(item => Number(item.dataset.start) <= slide);
    for (const item of chapters.children) {
      if (item === current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    }
    find('#slide-chapter').textContent = current ? shots[current.dataset.start].dataset.jump : '';
  }

  async function display(next) {
    slide = (next + shots.length) % shots.length;
    const link = shots[slide];
    const mine = ++request;
    const status = find('#image-status');
    markChapter();
    setZoom(false);
    showCount();
    find('#slide-name').textContent = link.textContent;
    find('#slide-copy').textContent = link.dataset.caption;
    find('#slide-source').textContent = link.dataset.source;
    screen.hidden = true;
    zoom.setAttribute('aria-disabled', 'true');
    status.textContent = 'Loading screen…';
    screen.src = link.href;
    screen.alt = link.textContent;
    try {
      await screen.decode();
      if (mine !== request) return;
      status.textContent = '';
      screen.hidden = false;
      zoom.removeAttribute('aria-disabled');
    } catch {
      if (mine === request)
        status.textContent = 'This image couldn’t load. The other screens are still available.';
    }
  }

  // WebKit can move focus to the body after a click in a modal, so listen on the document.
  function steer(event) {
    if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!index.hidden || (stage.classList.contains('zoomed') && document.activeElement === stage)) return;
    const target = {ArrowLeft: slide - 1, ArrowRight: slide + 1, Home: 0, End: shots.length - 1};
    if (!Object.hasOwn(target, event.key)) return;
    event.preventDefault();
    display(target[event.key]);
  }

  function swipe() {
    let start = null;
    const passive = {passive: true};
    stage.addEventListener(
      'touchstart',
      event => {
        start = !stage.classList.contains('zoomed') && event.touches.length === 1 ? event.touches[0] : null;
      },
      passive,
    );
    stage.addEventListener('touchcancel', () => (start = null), passive);
    stage.addEventListener(
      'touchend',
      event => {
        if (!start) return;
        const dx = event.changedTouches[0].clientX - start.clientX;
        const dy = event.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) display(slide + (dx > 0 ? -1 : 1));
        start = null;
      },
      passive,
    );
  }

  zoom.addEventListener('click', toggleZoom);
  screen.addEventListener('click', toggleZoom);
  overview.addEventListener('click', () => showIndex(index.hidden));
  find('.close').addEventListener('click', () => dialog.close());
  find('.previous').addEventListener('click', () => display(slide - 1));
  find('.next').addEventListener('click', () => display(slide + 1));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    request++;
    index.replaceChildren();
    chapters.replaceChildren();
    opener?.focus({preventScroll: true});
  });
  document.addEventListener('keydown', steer);
  swipe();

  return {
    open({name, links, trigger, start, overview: all}) {
      find('#gallery-name').textContent = name;
      opener = trigger;
      shots = links;
      slide = start;
      buildChapters();
      index.replaceChildren();
      dialog.showModal();
      showIndex(all);
    },
  };
}
