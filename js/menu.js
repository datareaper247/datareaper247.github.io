// Run as soon as the masthead is parsed, before the rest of the page paints.
// If the script is unavailable the links stay expanded and usable.
(() => {
  const menu = document.querySelector('#menu');
  const nav = document.querySelector('#sections');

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
  menu.closest('.masthead').classList.add('menu-ready');
})();
