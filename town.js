(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = document.createElement('div');
  bar.id = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const links = [...document.querySelectorAll('header nav a[href^="#"]')];
  const sections = links.map(a => document.querySelector(a.hash));
  function scrolled() {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    let current = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) current = i; });
    links.forEach((a, i) => i === current ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  }
  addEventListener('scroll', scrolled, {passive: true});
  scrolled();

  // The town keeps Almere time.
  const town = document.querySelector('.town');
  const clock = document.querySelector('#clock');
  function tell() {
    const now = new Date();
    const zone = {timeZone: 'Europe/Amsterdam'};
    const hour = Number(new Intl.DateTimeFormat('en-GB', {...zone, hour: '2-digit', hourCycle: 'h23'}).format(now));
    const time = new Intl.DateTimeFormat('en-GB', {...zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(now);
    const part = hour < 6 || hour > 21 ? 'night' : hour < 10 ? 'morning' : hour < 17 ? 'day' : 'evening';
    town.classList.remove('night', 'morning', 'day', 'evening');
    town.classList.add(part);
    clock.textContent = 'It’s ' + time + ' in Almere';
    clock.hidden = false;
  }
  tell();
  setInterval(tell, 30000);

  // A place's icon wakes as you reach it, and the results draw their line, once.
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.closest('.stop,.figures').classList.add('here');
      seen.unobserve(entry.target);
    }), {rootMargin: '0px 0px -25% 0px'});
    document.querySelectorAll('.stop>.place,.figures').forEach(el => seen.observe(el));
  }

  // The launch sails the route as you read it, and each stop it passes lights up.
  const voyage = document.querySelector('.voyage');
  if (!voyage) return;
  const boat = voyage.querySelector('img');
  const stops = [...document.querySelectorAll('.journey li')];
  const road = document.querySelector('#road');
  function sail() {
    const still = calm.matches || document.querySelector('#still-scenes')?.checked;
    const box = road.getBoundingClientRect();
    const p = still ? 1 : Math.min(1, Math.max(0, (innerHeight * .9 - box.top) / (box.height * .9)));
    boat.style.setProperty('--sail', (voyage.clientWidth - boat.offsetWidth) * p + 'px');
    const stacked = matchMedia('(max-width: 760px)').matches;
    stops.forEach((stop, i) => stop.classList.toggle('passed', stacked
      ? still || stop.getBoundingClientRect().top < innerHeight * .65
      : p >= i / stops.length));
  }
  addEventListener('scroll', sail, {passive: true});
  addEventListener('resize', sail);
  calm.addEventListener('change', sail);
  document.querySelector('#still-scenes')?.addEventListener('change', sail);
  sail();
})();
