import {onMotionChange, isStill} from '../motion.js';
import {painter, createCanvas} from './pixels.js';
import {rhythmArt, petalAt} from './rhythm-art.js';
import {START, long, flip, timeline, UNIT} from './pattern.js';

// Dry unpitched taps. A longer decay keeps even the last duration audible.
function makeClick(audio, duration) {
  const size = Math.floor(audio.sampleRate * duration);
  const buffer = audio.createBuffer(1, size, audio.sampleRate);
  const channel = buffer.getChannelData(0);
  let sample = 0;
  for (let i = 0; i < size; i++) {
    sample = sample * 0.72 + (Math.random() - 0.5) * 0.28;
    channel[i] = sample * Math.min(1, i / 30) * Math.exp((-6 * i) / size);
  }
  return buffer;
}

export function rhythm(view) {
  const root = view.closest('#rhythm');
  const controls = root.querySelector('.controls');
  const status = root.querySelector('.say');
  const keys = [...root.querySelectorAll('[data-beat]')];
  const play = root.querySelector('[data-act="play"]');
  const reset = root.querySelector('[data-act="reset"]');
  const canvas = view.querySelector('canvas');
  const screen = canvas.getContext('2d');
  if (!screen) return;
  const draw = rhythmArt();
  const sheet = createCanvas(310, 220);
  const g = painter(sheet.getContext('2d'));
  canvas.width = 620;
  canvas.height = 440;
  screen.imageSmoothingEnabled = false;
  let pattern = START;
  let audio,
    clicks,
    current,
    frame,
    highlight = -1;
  let sources = [];

  function paint(index = -1) {
    if (highlight >= 0) keys[highlight].classList.remove('sounding');
    highlight = index;
    if (index >= 0) keys[index].classList.add('sounding');
    draw(g, pattern, index);
    screen.drawImage(sheet, 0, 0, 620, 440);
  }
  function show(message = '') {
    const {total} = timeline(pattern);
    status.textContent = message + total + ' units';
    root.querySelector('code').textContent = pattern.toString(2).padStart(8, '0');
    for (const [i, key] of keys.entries()) {
      const heavy = long(pattern, i);
      key.setAttribute(
        'aria-label',
        'Beat ' + (i + 1) + ', ' + (heavy ? 'long. Make short' : 'short. Make long'),
      );
      key.dataset.length = heavy ? 'long' : 'short';
      key.setAttribute('aria-pressed', String(heavy));
      key.title = key.getAttribute('aria-label');
    }
    reset.disabled = pattern === START;
    paint();
  }
  function stop(message = '') {
    if (!current) return;
    current = null;
    for (const source of sources) source.stop();
    sources = [];
    cancelAnimationFrame(frame);
    play.textContent = 'Play rhythm';
    show(message);
  }
  function toggle(i) {
    stop();
    pattern = flip(pattern, i);
    show('Beat ' + (i + 1) + ' is ' + (long(pattern, i) ? 'long. ' : 'short. '));
  }
  async function listen() {
    if (current) {
      stop('Stopped. ');
      return;
    }
    const run = (current = {});
    play.textContent = 'Stop';
    const {beats, total} = timeline(pattern);
    try {
      audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
      if (audio.state !== 'running') await audio.resume();
      if (current !== run) return;
      clicks ??= [makeClick(audio, UNIT * 0.62), makeClick(audio, UNIT * 1.24)];
      const start = audio.currentTime + 0.04;
      for (const [i, beat] of beats.entries()) {
        const source = audio.createBufferSource();
        source.buffer = clicks[Number(long(pattern, i))];
        source.connect(audio.destination);
        source.start(start + beat * UNIT);
        sources.push(source);
      }
      status.textContent = 'Playing ' + total + ' units';
      // Schedule sound on the audio clock. Frames only follow its position.
      const follow = () => {
        if (current !== run) return;
        const elapsed = (audio.currentTime - start) / UNIT;
        if (elapsed >= total) {
          stop('Finished. ');
          return;
        }
        const i = beats.findLastIndex(t => t <= elapsed);
        if (!isStill() && highlight !== i) paint(i);
        frame = requestAnimationFrame(follow);
      };
      follow();
    } catch {
      if (current === run) stop('Audio unavailable. ');
    }
  }
  keys.forEach((key, i) => key.addEventListener('click', () => toggle(i)));
  play.addEventListener('click', listen);
  reset.addEventListener('click', () => {
    stop();
    pattern = START;
    show('Original pattern. ');
  });
  function position(event) {
    const box = canvas.getBoundingClientRect();
    return petalAt(
      ((event.clientX - box.left) * 310) / box.width,
      ((event.clientY - box.top) * 220) / box.height,
    );
  }
  canvas.addEventListener('click', event => {
    const i = position(event);
    if (i >= 0) toggle(i);
  });
  canvas.addEventListener('pointermove', event => {
    canvas.style.cursor = position(event) >= 0 ? 'pointer' : '';
  });
  const unsubscribe = onMotionChange(() => stop());
  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(entries => {
          if (!entries.at(-1).isIntersecting) stop();
        })
      : null;
  observer?.observe(root);
  function leave(event) {
    stop();
    // Back/forward cache keeps this very page alive, including the user's edits.
    if (event.persisted) return;
    unsubscribe();
    observer?.disconnect();
    removeEventListener('pagehide', leave);
    if (audio && audio.state !== 'closed') audio.close().catch(() => {});
  }
  addEventListener('pagehide', leave);
  show();
  controls.hidden = false;
}
