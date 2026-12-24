(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = document.createElement('div');
  bar.id = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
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

  for (const card of document.querySelectorAll('.feature,.projects a,.garden')) {
    card.classList.add('glow');
    card.addEventListener('pointermove', e => {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--x', e.clientX - box.left + 'px');
      card.style.setProperty('--y', e.clientY - box.top + 'px');
    });
  }

  // Sections rise in once. Anything already on screen is left alone.
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) {
      e.target.classList.add('shown');
      observer.unobserve(e.target);
    }
  }, {rootMargin: '0px 0px -8% 0px'});
  for (const item of document.querySelectorAll('.track li,.journey li,.employer-title,.feature,.garden,.projects a')) {
    if (item.getBoundingClientRect().top < innerHeight) continue;
    item.classList.add('reveal');
    observer.observe(item);
  }
  addEventListener('beforeprint', () => document.querySelectorAll('.reveal').forEach(e => e.classList.add('shown')));
})();
