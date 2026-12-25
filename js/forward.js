// The home page's old anchors. Stories and the toolbox moved to work/, and two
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
  const renamed = {town: 'build', greenhouse: 'bench', projects: 'code'};

  function forward() {
    const id = location.hash.slice(1);
    if (moved.includes(id)) location.replace(`work/#${id}`);
    else if (id === 'experience') location.replace('work/');
    else if (Object.hasOwn(renamed, id)) location.replace(`#${renamed[id]}`);
  }
  addEventListener('hashchange', forward);
  forward();
})();
