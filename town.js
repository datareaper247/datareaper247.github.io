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

  // Sections rise in once. Anything already on screen is left alone.
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      e.target.classList.add('shown');
      observer.unobserve(e.target);
    }
  }, {rootMargin: '0px 0px -8% 0px'});
  for (const item of document.querySelectorAll('.journey li,.employer-title,.feature,.garden,.bench,.place,.projects a')) {
    if (item.getBoundingClientRect().top < innerHeight) continue;
    item.classList.add('reveal');
    observer.observe(item);
  }
  addEventListener('beforeprint', () => document.querySelectorAll('.reveal').forEach(e => e.classList.add('shown')));
})();
