// The home page's old anchors. Stories and the toolbox moved to work/, and some
// places were renamed. It is listed before main.js, so it runs first.
(() => {
  const moved = [
    'application',
    'atlas',
    'billing',
    'business-tools',
    'commerce',
    'coordination',
    'escalation',
    'expert',
    'hackathons',
    'infrastructure',
    'integrations',
    'intern',
    'labels',
    'leadership',
    'migration',
    'on-call',
    'performance',
    'product',
    'rebound',
    'reconciliation',
    'releases',
    'routing',
    'skills',
    'store-operations',
    'storefront',
    'support',
    'texas',
    'try-it',
  ];
  const renamed = {
    slits: 'build',
    observatory: 'build',
    rhythm: 'build',
    town: 'build',
    greenhouse: 'bench',
    projects: 'code',
  };

  function forward() {
    const id = location.hash.slice(1);
    if (moved.includes(id)) location.replace(`work/#${id}`);
    else if (id === 'experience') location.replace('work/');
    else if (Object.hasOwn(renamed, id)) location.replace(`#${renamed[id]}`);
  }
  // A bookmark can point to a drawer itself or to one of the projects inside it.
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    const details = target?.closest('details.drawer');
    if (!details) return;
    details.open = true;
    target.scrollIntoView();
  }
  addEventListener('hashchange', forward);
  addEventListener('hashchange', reveal);
  addEventListener('DOMContentLoaded', reveal);
  forward();
})();
