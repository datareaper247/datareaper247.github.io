// A deep link can paint before the navigation module loads. Expand the linked
// story as it is parsed so later headings start in their final positions.
(() => {
  const id = location.hash.slice(1);
  if (!id) return;
  const observer = new MutationObserver(() => {
    const target = document.getElementById(id);
    if (!target) return;
    if (target.matches('.compact')) {
      const details = target.querySelector('details');
      if (!details) return;
      details.open = true;
    }
    observer.disconnect();
  });
  observer.observe(document.querySelector('main'), {childList: true, subtree: true});
  document.addEventListener('DOMContentLoaded', () => observer.disconnect(), {once: true});
})();
