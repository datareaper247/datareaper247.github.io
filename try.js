(() => {
  // A small, made-up conveyor: queue, safe retry and duplicate check.
  const box = document.querySelector('#try-it');
  if (!box) return;
  const lane = box.querySelector('.lane');
  const till = box.querySelector('.till');
  const say = box.querySelector('.try-say');
  const breaker = box.querySelector('[data-do="break"]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const count = {billed: 0, waiting: 0, ignored: 0};
  const billed = new Set();
  let queue = [];
  let broken = false;
  let last = 0;
  box.hidden = false;

  function show(text) {
    for (const [name, value] of Object.entries(count)) box.querySelector(`[data-n="${name}"]`).textContent = value;
    if (text) say.textContent = text;
  }
  function bill(id) {
    if (billed.has(id)) {
      count.ignored++;
      return `Parcel ${id} turned up again. It was already billed, so nobody pays twice.`;
    }
    billed.add(id);
    count.billed++;
    return `Parcel ${id} is home and billed once.`;
  }
  function arrive(id) {
    if (broken) {
      queue.push(id);
      count.waiting = new Set(queue).size;
      show(`Billing is down. Parcel ${id} waits in the queue and nothing is lost.`);
    } else show(bill(id));
  }
  function send(id, delay = 0) {
    const still = calm.matches || document.querySelector('#still-scenes')?.checked;
    if (still || !lane.animate) return arrive(id);
    const parcel = document.createElement('i');
    parcel.textContent = id;
    lane.append(parcel);
    const far = lane.clientWidth - 40;
    const run = parcel.animate(
      [0, .333, .333, .667, .667, 1].map((x, i) => ({transform: `translateX(${far * x}px)`, offset: [0, .28, .36, .64, .72, 1][i]})),
      {duration: 2200, delay, easing: 'ease-in-out', fill: 'both'});
    run.onfinish = () => { parcel.remove(); arrive(id); };
  }
  box.addEventListener('click', event => {
    const act = event.target.closest('button')?.dataset.do;
    if (act === 'send') send(++last);
    if (act === 'twice') { send(++last); send(last, 450); }
    if (act === 'break') {
      broken = !broken;
      breaker.classList.toggle('on', broken);
      breaker.textContent = broken ? 'Fix billing' : 'Break billing';
      till.classList.toggle('down', broken);
      if (broken) return show('You broke billing. Labels and carriers carry on. Send a parcel and see.');
      const waiting = queue;
      queue = [];
      const before = count.billed;
      waiting.forEach(bill);
      const caught = count.billed - before;
      const repeats = waiting.length - caught;
      count.waiting = 0;
      show(waiting.length ? `Billing is back. It billed ${caught} waiting ${caught === 1 ? 'parcel' : 'parcels'} once${repeats ? ` and ignored ${repeats} ${repeats === 1 ? 'repeat' : 'repeats'}` : ''}.` : 'Billing is back.');
    }
  });
})();
