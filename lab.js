// Three small live drawings for "What I build": a circuit, the double-slit
// experiment and a build-and-check robot. Each is painted in whole pixels on a
// 310 x 220 sheet and shown at an integer scale. Without JavaScript the static
// sentence below each drawing stands on its own.
(() => {
  const labs = document.querySelectorAll('.lab[data-lab]');
  if (!labs.length) return;
  const {abs, floor, ceil, round, min, max, sin, cos, sqrt, PI, random} = Math;
  const W = 310, H = 220, INK = '#17122b';
  const pause = document.querySelector('#still-scenes');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = document.querySelector('#gallery');
  const still = () => pause ? pause.checked : reduce.matches;

  /* ---------- Whole-pixel painting ---------- */
  function sheet(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function painter(p) {
    const r = (x, y, w, h, c) => { p.fillStyle = c; p.fillRect(round(x), round(y), round(w), round(h)); };
    // A block with clipped corners, dark outline, lit top and left, shaded bottom and right.
    const box = (x, y, w, h, fill, light, shade, line = INK) => {
      r(x + 1, y, w - 2, h, line); r(x, y + 1, w, h - 2, line);
      r(x + 1, y + 1, w - 2, h - 2, fill);
      if (light) { r(x + 1, y + 1, w - 3, 1, light); r(x + 1, y + 1, 1, h - 3, light); }
      if (shade) { r(x + 2, y + h - 2, w - 3, 1, shade); r(x + w - 2, y + 2, 1, h - 3, shade); }
    };
    const disc = (cx, cy, rad, c) => {
      p.fillStyle = c;
      for (let y = -rad; y <= rad; y++) {
        const half = floor(sqrt((rad + .4) ** 2 - y * y));
        p.fillRect(round(cx) - half, round(cy) + y, 2 * half + 1, 1);
      }
    };
    const line = (x0, y0, x1, y1, c, w = 1) => {
      p.fillStyle = c;
      const n = max(abs(x1 - x0), abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) p.fillRect(round(x0 + (x1 - x0) * i / n - (w - 1) / 2), round(y0 + (y1 - y0) * i / n - (w - 1) / 2), w, w);
    };
    const path = (pts, c, w) => { for (let i = 1; i < pts.length; i++) line(...pts[i - 1], ...pts[i], c, w); };
    const poly = (pts, c) => {
      p.fillStyle = c;
      const ys = pts.map(q => q[1]);
      for (let y = min(...ys); y < max(...ys); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
          if ((ay <= y + .5) !== (by <= y + .5)) xs.push(ax + (bx - ax) * (y + .5 - ay) / (by - ay));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) p.fillRect(round(xs[i]), y, round(xs[i + 1]) - round(xs[i]), 1);
      }
    };
    // Soft light made of stepped rings, so it stays pixel-crisp.
    const glow = (cx, cy, rad, rgb, a) => {
      for (let i = 3; i >= 1; i--) disc(cx, cy, round(rad * i / 3), `rgba(${rgb},${a / 3})`);
    };
    return {p, r, box, disc, line, path, poly, glow};
  }

  /* ---------- Circuit ---------- */
  const SENSORS = [
    {key: 'ph', name: 'pH', color: '#e79bff', y: 22, rgb: '231,155,255',
      trace: [[84, 22], [90, 22], [96, 28], [96, 44], [102, 50]]},
    {key: 'temperature', name: 'temperature', color: '#ff8a4c', y: 74, rgb: '255,138,76',
      trace: [[84, 74], [88, 74], [96, 66], [102, 66]]},
    {key: 'nutrients', name: 'nutrient', color: '#ffd45c', y: 126, rgb: '255,212,92',
      trace: [[84, 126], [88, 122], [88, 86], [96, 78], [102, 78]]},
    {key: 'water', name: 'water level', color: '#6ff3ff', y: 178, rgb: '111,243,255',
      trace: [[84, 178], [92, 170], [92, 100], [102, 90], [110, 90]]}
  ];
  const CANAL_A = [[122, 94], [122, 134]];                                  // Arduino to IC
  const CANAL_B = [[146, 147], [164, 147], [182, 129], [182, 126]];         // IC to Raspberry Pi
  const CANAL_C = [[212, 126], [212, 136], [224, 148], [224, 152]];         // Pi to screen
  const WAVES = {
    idle: u => .06 * sin(u * 5.3) + .03 * sin(u * 13),
    ph: u => .78 * sin(u * 4.2),
    temperature: u => .8 * sin(u * 1.9) + .1 * sin(u * 9),
    nutrients: u => (floor(u * 2.6) % 4 - 1.5) * .52,
    water: u => (sin(u * 5.5) > 0 ? .6 : -.6) + .18 * sin(u * 17)
  };
  const SCREEN = {x: 183, y: 156, w: 110, h: 42};

  function circuitArt(g) {
    const {r, box, disc, line, path, poly, glow} = g;
    // Soldering mat, seen a little from above.
    poly([[6, 3], [304, 3], [310, 212], [0, 212]], INK);
    poly([[7, 4], [303, 4], [308, 210], [2, 210]], '#26315f');
    poly([[10, 7], [300, 7], [305, 207], [5, 207]], '#2c3a6b');
    r(8, 4, 294, 1, '#5266a8'); r(2, 210, 306, 4, '#161d42'); r(3, 214, 304, 2, '#0b0f26');
    for (let y = 14; y < 206; y += 8) for (let x = 14; x < 302; x += 8) r(x, y, 1, 1, '#3d4d85');
    g.p.save(); g.p.translate(76, 1);
    // Parts tray moulded into the mat, with screws and spare resistors.
    for (let i = 0; i < 4; i++) { box(166 + i * 15, 8, 14, 10, '#1c2650', null, '#4a5c99'); }
    [[170, 12], [174, 14], [172, 11]].forEach(([x, y]) => { r(x, y, 2, 2, '#c7cbe0'); r(x, y + 2, 2, 1, '#767c9c'); });
    [[184, 11], [188, 14]].forEach(([x, y]) => { r(x, y, 8, 1, '#c7cbe0'); r(x + 2, y - 1, 4, 3, '#d9a566'); r(x + 3, y - 1, 1, 3, '#8e3b2e'); });
    [[200, 11], [204, 13]].forEach(([x, y]) => { disc(x, y, 2, '#f47b45'); r(x - 1, y - 1, 1, 1, '#ffd2b0'); });
    [[213, 10], [217, 13]].forEach(([x, y]) => r(x, y, 5, 3, '#69d38b'));
    g.p.restore();

    // The board, with a thick lit edge and a shadow on the mat.
    poly([[84, 17], [236, 17], [242, 204], [78, 204]], 'rgba(8,10,30,.45)');
    poly([[82, 13], [233, 13], [238, 198], [76, 198]], INK);
    poly([[83, 14], [232, 14], [237, 195], [77, 195]], '#1d6b4a');
    r(83, 14, 149, 1, '#6fd69a');
    r(77, 195, 160, 3, '#0f3d2e'); r(78, 195, 158, 1, '#4fae7a');
    // Canal rings, etched faintly like the city plan.
    for (const rad of [26, 44, 62, 80, 98]) {
      for (let a = 0; a <= PI; a += .7 / rad) {
        const x = 158 + rad * cos(a) * .92, y = 16 + rad * sin(a) * 1.55;
        if (x > 82 && x < 233 && y < 192) { r(x, y, 2, 1, '#24805a'); r(x, y + 1, 2, 1, '#175a3f'); }
      }
    }
    for (const a of [.35, .85, 1.55, 2.25, 2.8]) line(158 + 24 * cos(a), 16 + 37 * sin(a), 158 + 70 * cos(a), 16 + 116 * sin(a), '#207551');
    // Screw holes.
    [[88, 19], [227, 19], [85, 188], [229, 188]].forEach(([x, y]) => { disc(x, y, 3, '#d9a94a'); disc(x, y, 2, '#ffe08a'); disc(x, y, 1, INK); });

    // Copper canals.
    const copper = pts => {
      path(pts.map(([x, y]) => [x + 1, y + 1]), '#0f3d2e', 3);
      path(pts, '#c98a3c', 3); path(pts, '#f2bd6b', 1);
      for (const [x, y] of [pts[0], pts[pts.length - 1]]) { disc(x, y, 2, '#f2bd6b'); r(x, y, 1, 1, INK); }
    };
    SENSORS.forEach(s => copper(s.trace));
    [CANAL_A, CANAL_B, CANAL_C].forEach(copper);
    copper([[190, 40], [200, 30], [220, 30]]); copper([[108, 186], [150, 186], [158, 178], [168, 178]]);
    copper([[220, 72], [228, 64], [228, 40]]);

    // Resistors, capacitors and solder points.
    const resistor = (x, y) => { r(x - 3, y + 2, 16, 1, '#c7cbe0'); box(x, y, 10, 5, '#d9b27a', '#f3d7a6', '#a87b4a'); r(x + 2, y + 1, 1, 3, '#8e3b2e'); r(x + 4, y + 1, 1, 3, INK); r(x + 6, y + 1, 1, 3, '#f47b45'); };
    resistor(196, 46); resistor(196, 56); resistor(112, 116); resistor(146, 172);
    const cap = (x, y, c, l) => { disc(x + 2, y + 3, 5, 'rgba(8,10,30,.45)'); disc(x, y, 5, INK); disc(x, y, 4, c); disc(x - 1, y - 1, 2, l); r(x - 2, y, 5, 1, INK); r(x, y - 2, 1, 5, INK); };
    cap(218, 56, '#5b6bb0', '#9fb0f0'); cap(108, 176, '#2a2545', '#7d77a8'); cap(152, 110, '#c7cbe0', '#fff');
    for (let i = 0; i < 6; i++) { r(140 + i * 5, 118, 3, 3, '#c7cbe0'); r(140 + i * 5, 121, 3, 1, '#0f3d2e'); }
    box(166, 160, 8, 12, '#2a2545', '#5a5484'); box(178, 160, 8, 12, '#2a2545', '#5a5484');

    const silk = (x, y, w) => { for (let i = 0; i < w; i += 4) r(x + i, y, 2, 1, '#9fe0bd'); };
    silk(188, 40, 14); silk(188, 64, 26); silk(108, 24, 34); silk(166, 182, 40); silk(90, 186, 14);
    box(168, 30, 14, 8, '#c7cbe0', '#fff', '#7c82a4'); r(171, 33, 8, 1, '#70769a');
    for (let i = 0; i < 3; i++) { r(171 + i * 5, 46, 2, 4, '#dfe3f3'); } box(169, 49, 15, 9, '#2a2545', '#5a5484');
    for (let i = 0; i < 4; i++) { box(196 + i * 8, 186, 5, 5, '#2a2545', '#5a5484'); r(197 + i * 8, 185, 3, 1, ['#ff5c4a', '#ffd45c', '#8cffb0', '#8fb4ff'][i]); }
    box(186, 20, 20, 9, '#1d4fa8', '#8fb4ff', '#123474'); for (let i = 0; i < 3; i++) disc(191 + i * 5, 24, 1, '#dfe3f3');

    // Arduino: teal board, silver USB, black power jack, header rows, long chip.
    r(105, 39, 58, 58, 'rgba(8,10,30,.45)');
    box(100, 35, 58, 58, '#1f8f9e', '#63d6dc', '#125563');
    r(101, 90, 56, 2, '#125563');
    box(95, 40, 19, 14, '#c7cbe0', '#fff', '#7c82a4'); r(98, 43, 6, 8, '#8a90b0');
    box(97, 70, 13, 14, '#2a2545', '#5a5484', INK); r(98, 74, 3, 6, INK);
    for (const [x, y, n] of [[118, 37, 9], [116, 85, 10]]) {
      box(x, y, n * 4 + 1, 5, '#2a2545', '#4a4470');
      for (let i = 0; i < n; i++) r(x + 2 + i * 4, y + 2, 2, 1, '#f2d27a');
    }
    for (let i = 0; i < 9; i++) { r(122 + i * 3, 59, 1, 18, '#dfe3f3'); }
    box(120, 62, 30, 12, '#211c38', '#4a4470', INK); disc(124, 68, 1, '#8a84b5'); r(130, 66, 14, 1, '#6a648f'); r(130, 69, 9, 1, '#6a648f');
    disc(121, 50, 4, INK); disc(121, 50, 3, '#d64a3a'); r(119, 48, 2, 1, '#ffb0a0');
    box(139, 47, 13, 8, '#c7cbe0', '#fff', '#7c82a4');

    // The IC: a black chip with legs and a dot.
    r(114, 139, 36, 26, 'rgba(8,10,30,.45)');
    for (let i = 0; i < 6; i++) for (const y of [131, 158]) { r(111 + i * 6, y, 3, 6, '#dfe3f3'); r(111 + i * 6, y + 5, 3, 1, '#767c9c'); }
    box(107, 135, 39, 25, '#2b2543', '#6a638f', '#15102a');
    disc(114, 153, 2, '#8a84b5'); r(107, 144, 3, 6, '#15102a'); r(118, 142, 20, 1, '#8f89b3'); r(118, 146, 14, 1, '#6a648f');

    // Raspberry Pi: green board, gold pin header, silver chip and ports.
    r(169, 76, 68, 54, 'rgba(8,10,30,.45)');
    box(164, 71, 68, 54, '#2f9e58', '#8cf0ab', '#186036');
    r(165, 122, 66, 2, '#186036');
    box(168, 73, 46, 9, '#2a2545', '#4a4470');
    for (let i = 0; i < 11; i++) for (const y of [75, 79]) { r(170 + i * 4, y - 1, 2, 2, '#ffe08a'); r(170 + i * 4, y, 2, 1, '#b8862f'); }
    box(178, 91, 22, 21, '#c7cbe0', '#fff', '#7c82a4'); r(182, 95, 13, 12, '#9aa0c0'); r(182, 95, 13, 1, '#eef0fa');
    for (const y of [73, 90, 107]) { box(214, y, 23, 15, '#c7cbe0', '#fff', '#6f759a'); r(232, y + 3, 3, 9, '#2a2545'); r(232, y + 4, 1, 7, '#1d4fa8'); r(217, y + 4, 10, 1, '#8a90b0'); r(217, y + 8, 10, 1, '#8a90b0'); }
    box(170, 116, 12, 7, '#c7cbe0', '#fff', '#7c82a4'); box(186, 117, 16, 6, '#211c38', '#4a4470');
    for (const [x, y] of [[167, 87], [209, 87], [167, 110]]) { disc(x + 1, y, 2, '#ffe08a'); r(x + 1, y, 1, 1, INK); }

    // Sensors lie on the mat, each with its cable running to the board.
    const cable = (y, c, hi) => {
      path([[60, y + 2], [68, y + 2], [72, y], [86, y]], INK, 5);
      path([[60, y + 2], [68, y + 2], [72, y], [86, y]], c, 3); path([[60, y + 1], [68, y + 1], [72, y - 1], [85, y - 1]], hi, 1);
      box(81, y - 4, 7, 9, '#f6f3ea', '#fff', '#9a93b8');
    };
    cable(22, '#8a55b8', '#d3a5f5'); cable(74, '#3a3458', '#77709a'); cable(126, '#3a3458', '#77709a'); cable(178, '#b8476a', '#ff9ab0');
    const shadow = (x, y, w) => r(x + 3, y, w, 4, 'rgba(8,10,30,.45)');
    // pH: glass bulb in a guard, white body, purple cap.
    shadow(10, 30, 50);
    box(18, 15, 30, 15, '#e8e5f4', '#fff', '#a9a3c8');
    disc(15, 22, 6, INK); disc(15, 22, 5, '#8fe4f0'); disc(14, 21, 2, '#e8fdff'); r(10, 22, 11, 1, '#3f97b0');
    r(20, 16, 4, 13, '#8a55b8'); r(20, 16, 4, 2, '#d3a5f5');
    box(46, 13, 15, 19, '#8a55b8', '#d3a5f5', '#54307a'); r(50, 15, 1, 15, '#54307a'); r(54, 15, 1, 15, '#54307a');
    r(26, 21, 14, 1, '#8a55b8'); r(26, 24, 9, 1, '#a9a3c8');
    // Temperature: stainless probe with heat-shrink collar.
    shadow(10, 80, 50);
    box(9, 69, 36, 11, '#c7cbe0', '#fff', '#70769a'); r(11, 72, 32, 1, '#fff'); r(11, 76, 32, 1, '#9aa0c0');
    r(9, 69, 1, 2, '#2c3a6b'); r(9, 78, 1, 2, '#2c3a6b');
    box(42, 67, 14, 15, '#2a2545', '#6a638f', INK); r(46, 69, 1, 11, '#f47b45'); r(49, 69, 1, 11, '#f47b45');
    box(54, 70, 8, 9, '#3a3458', '#77709a');
    // Nutrients: conductivity probe with two steel prongs.
    shadow(10, 133, 50);
    for (const y of [118, 129]) box(8, y, 20, 5, '#dfe3f3', '#fff', '#80869f');
    box(25, 114, 26, 24, '#35304f', '#77709a', INK); r(30, 116, 2, 20, '#ffd45c'); r(34, 116, 1, 20, '#b8862f');
    box(49, 119, 13, 14, '#211c38', '#4a4470'); r(53, 121, 1, 10, '#5a5484'); r(57, 121, 1, 10, '#5a5484');
    // Water level: a slim red board with a comb of copper strips.
    shadow(9, 188, 52);
    box(8, 167, 54, 21, '#c8434a', '#ff8a80', '#7e2533');
    for (let i = 0; i < 5; i++) { r(11, 170 + i * 4, 28, 1, i % 2 ? '#ffe08a' : '#f2bd6b'); r(i % 2 ? 38 : 11, 170 + i * 4, 1, i < 4 ? 4 : 1, '#f2bd6b'); }
    box(43, 172, 9, 11, '#211c38', '#4a4470'); r(55, 171, 3, 3, '#f6f3ea'); r(55, 181, 3, 3, '#c7cbe0');

    // Soldering iron resting in a coiled stand, with sponge and solder.
    poly([[244, 96], [304, 96], [306, 118], [242, 118]], INK);
    poly([[245, 97], [303, 97], [304, 112], [244, 112]], '#55496e'); r(244, 112, 61, 5, '#332a4a'); r(246, 98, 56, 1, '#8d80ad');
    box(276, 100, 24, 10, '#d9b04a', '#ffe08a', '#9a7426'); for (const [x, y] of [[280, 103], [286, 106], [292, 103], [296, 106]]) r(x, y, 2, 1, '#8a6a20');
    line(266, 76, 262, 98, INK, 7); line(266, 76, 262, 98, '#8a90b0', 4);
    const ring = (u, front) => { // half a turn of the holder around the barrel
      const cx = 248 + 18 * u, cy = 42 + 21 * u, rad = 11 - u;
      for (let a = 0; a <= PI; a += .09) {
        const k = front ? a : a + PI, x = cx + cos(k) * rad * .76 - sin(k) * 3, y = cy - cos(k) * rad * .65 - sin(k) * 3;
        r(x - 1, y - 1, 3, 3, front ? '#c7cbe0' : '#767c9c'); r(x - 1, y - 1, 1, 1, front ? '#fff' : '#9aa0c0'); r(x, y + 2, 2, 1, INK);
      }
    };
    // The iron itself, tip up and to the left, handle down to the right.
    for (const u of [.3, .85]) ring(u, false);
    line(248, 41, 262, 57, INK, 5); line(248, 41, 262, 57, '#c7cbe0', 3); line(248, 40, 261, 55, '#fff', 1);
    r(246, 39, 4, 4, '#ffb45c');
    line(262, 58, 290, 89, INK, 13); line(262, 58, 290, 89, '#2f63c4', 11); line(264, 56, 291, 86, '#8fb4ff', 2); line(260, 62, 286, 91, '#173a80', 3);
    line(262, 58, 265, 61, '#c7cbe0', 9);
    line(271, 68, 273, 70, '#f6f3ea', 11); line(285, 83, 287, 85, '#17122b', 11);
    path([[293, 94], [299, 92], [303, 82], [303, 66], [298, 58]], '#1d1838', 2);
    for (const u of [.3, .85]) ring(u, true);
    glow(247, 40, 9, '255,160,80', .3);
    // Solder reel.
    disc(290, 130, 9, 'rgba(8,10,30,.45)'); disc(288, 127, 9, INK); disc(288, 127, 8, '#c7cbe0'); disc(288, 127, 5, '#8a90b0'); disc(288, 127, 2, INK);
    r(283, 121, 6, 1, '#fff'); path([[282, 134], [276, 140], [267, 140], [262, 135], [264, 130], [270, 129], [272, 133], [268, 137], [258, 139], [248, 136]], '#c7cbe0', 1);

    // Dashboard screen on a little stand.
    const {x, y, w, h} = SCREEN;
    r(x + 2, y + h + 4, w + 4, 8, 'rgba(8,10,30,.4)');
    box(x + w / 2 - 9, y + h + 4, 18, 8, '#55496e', '#8d80ad', '#332a4a');
    box(x + w / 2 - 24, y + h + 10, 48, 6, '#6a5d86', '#a99cc8', '#332a4a');
    box(x - 6, y - 6, w + 12, h + 12, '#4b416b', '#9a8fc0', '#2a2247');
    r(x - 2, y - 2, w + 4, h + 4, INK); r(x, y, w, h, '#0d1c33');
    for (let i = x + 5; i < x + w; i += 10) for (let j = y + 6; j < y + h; j += 10) r(i, j, 1, 1, '#2b4a6e');
    r(x + w - 2, y + h + 2, 2, 2, '#69d38b');
  }

  function along(pts) {
    let len = 0;
    const segs = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const d = sqrt((bx - ax) ** 2 + (by - ay) ** 2);
      segs.push({ax, ay, bx, by, from: len, d, hidden: pts.gaps.has(i)});
      len += d;
    }
    return {len, at(s) {
      for (const g of segs) if (s >= g.from && s <= g.from + g.d) {
        const u = g.d ? (s - g.from) / g.d : 0;
        return g.hidden ? null : [g.ax + (g.bx - g.ax) * u, g.ay + (g.by - g.ay) * u];
      }
      return null;
    }};
  }

  function circuit(say) {
    const art = sheet(W, H);
    circuitArt(painter(art.getContext('2d')));
    const routes = SENSORS.map(s => {
      const parts = [[[62, s.y + 2], [70, s.y + 2], [74, s.y], [84, s.y]], s.trace.slice(1), CANAL_A, CANAL_B, CANAL_C];
      const pts = [], gaps = new Set();
      parts.forEach((part, i) => { if (i > 1) gaps.add(pts.length); pts.push(...part); });
      pts.gaps = gaps;
      return along(pts);
    });
    let pulses = [], clock = 0, ambient = 0, next = 0, shown = 'idle', chosen = -1, until = 0;
    const SPEED = 130, RATE = 26;
    let trail = [];
    const sample = (kind, n) => WAVES[kind](n / RATE * 1.6);
    let n = 0;
    function push() {
      n++;
      trail.push({v: sample(shown, n), kind: shown});
      if (trail.length > SCREEN.w - 4) trail.shift();
    }
    for (let i = 0; i < SCREEN.w - 4; i++) push();
    let acc = 0;
    return {
      labels: [['pH', 35, 45], ['Temperature', 43, 95], ['Nutrients', 40, 148], ['Water level', 43, 200], ['Arduino', 131, 101], ['IC', 127, 172], ['Raspberry Pi', 200, 137]],
      line: 'A drawing of the parts I like to work with. Press a sensor to send a signal.',
      acts: [['ph', 'pH', /ph/], ['temperature', 'Temperature', /temp/], ['nutrients', 'Nutrients', /nutri/], ['water', 'Water level', /water|level/]],
      act(key) {
        chosen = SENSORS.findIndex(s => s.key === key);
        const s = SENSORS[chosen];
        pulses = [{i: chosen, s: 0, bright: true}];
        const sentence = `The ${s.name} signal travels from the sensor, through the board, to the screen.`;
        say(sentence, true);
        until = clock + 9;
        if (still()) {
          shown = s.key; trail = [];
          for (let i = 0; i < SCREEN.w - 4; i++) push();
        }
      },
      wake() { // a still frame should show a reading, not an empty line
        if (chosen < 0) { shown = 'temperature'; trail = []; n = 0; for (let i = 0; i < SCREEN.w - 4; i++) push(); shown = 'idle'; }
      },
      step(dt) {
        clock += dt; ambient -= dt;
        if (ambient <= 0 && clock > until - 6) { pulses.push({i: next++ % 4, s: 0, bright: false}); ambient = .9; }
        for (const q of pulses) {
          q.s += dt * SPEED * (q.bright ? 1.15 : 1);
          if (q.bright && !q.done && q.s >= routes[q.i].len) { q.done = true; shown = SENSORS[q.i].key; }
        }
        pulses = pulses.filter(q => q.s < routes[q.i].len + 14);
        if (chosen >= 0 && clock > until) { chosen = -1; shown = 'idle'; }
        acc += dt * RATE;
        while (acc >= 1) { push(); acc--; }
      },
      draw(g, frozen) {
        const {p, r, disc, glow, path} = g;
        p.drawImage(art, 0, 0);
        if (chosen >= 0) {
          const s = SENSORS[chosen];
          glow(34, s.y, 28, s.rgb, .45);
          p.drawImage(art, 6, s.y - 11, 56, 23, 6, s.y - 11, 56, 23);
          r(62, s.y - 9, 4, 4, '#fff'); r(63, s.y - 8, 2, 2, s.color);
          if (frozen) { // the whole route stays lit
            for (let d = 0; d < routes[chosen].len; d += 1) { const q = routes[chosen].at(d); if (q) r(q[0] - 1, q[1] - 1, 2, 2, s.color); }
          }
        }
        const dots = frozen ? (chosen >= 0 ? [{i: chosen, s: routes[chosen].len * .55, bright: true}] : SENSORS.map((_, i) => ({i, s: 18 + i * 22, bright: false}))) : pulses;
        for (const q of dots) {
          const c = SENSORS[q.i];
          for (let k = q.bright ? 16 : 7; k >= 0; k--) {
            const at = routes[q.i].at(q.s - k * 1.6);
            if (!at) continue;
            const a = 1 - k / 18;
            if (q.bright) { r(at[0] - 2, at[1] - 2, 4, 4, `rgba(${c.rgb},${a})`); if (!k) { glow(at[0], at[1], 10, c.rgb, .6); r(at[0] - 3, at[1] - 3, 6, 6, c.color); r(at[0] - 1, at[1] - 1, 3, 3, '#fff'); } }
            else { r(at[0] - 1, at[1] - 1, 2, 2, `rgba(${c.rgb},${a})`); if (!k) r(at[0] - 1, at[1] - 1, 2, 2, '#fff4d0'); }
          }
        }
        // The screen line.
        const {x, y, w, h} = SCREEN, mid = y + h / 2;
        let prev = null;
        trail.forEach((q, i) => {
          const s = SENSORS.find(v => v.key === q.kind);
          const c = s ? s.color : '#69d38b', rgb = s ? s.rgb : '105,211,139';
          const X = x + 2 + i, Y = round(mid - q.v * (h / 2 - 4));
          r(X, Y, 1, y + h - Y, `rgba(${rgb},.13)`);
          const a = prev === null ? Y : prev;
          r(X, min(a, Y), 1, abs(a - Y) + 2, c);
          prev = Y;
        });
        if (prev !== null) { r(x + w - 3, prev - 1, 3, 3, '#fff'); }
        glow(x + w / 2, y + h + 8, 30, '120,190,255', .06);
        // LEDs and smoke.
        const t = frozen ? 1 : clock;
        r(143, 58, 3, 2, sin(t * 6) > 0 ? '#ffd45c' : '#7a5a20'); r(152, 58, 3, 2, '#69d38b');
        r(206, 116, 3, 2, '#ff5c4a'); r(206, 120, 3, 2, sin(t * 9) * sin(t * 3.7) > 0 ? '#8cffb0' : '#1f6a3a');
        for (let i = 0; i < 26; i++) {
          const u = (i / 26 + (frozen ? 0 : t * .2)) % 1;
          const sx = 246 + sin(u * 9 - t * 1.6) * (1 + u * 7) - u * 4, sy = 37 - u * 34;
          r(sx, sy, u < .6 ? 2 : 3, 2, `rgba(225,220,255,${.55 * (1 - u)})`);
        }
      }
    };
  }

  /* ---------- Double slit ---------- */
  // Fraunhofer intensity at height y (screen rows from the centre):
  // a sinc squared envelope from one slit's width, times cos squared fringes
  // from the two slits' separation. Envelope zero at 88 rows, fringes every 22.
  const ENVELOPE = 88, FRINGE = 22, HALF = 92, STRIP = 44;
  function intensity(y, both) {
    const a = PI * y / ENVELOPE;
    const env = a === 0 ? 1 : (sin(a) / a) ** 2;
    return both ? env * cos(PI * y / FRINGE) ** 2 : env;
  }
  // Rejection sampling: exact for the formula above, restricted to the screen.
  function landing(both, rand = random) {
    for (;;) {
      const y = (rand() * 2 - 1) * HALF;
      if (rand() < intensity(y, both)) return y;
    }
  }

  function slit(say, button) {
    const SX = 224, SY = 10, CY = SY + HALF, TOTAL = 4200, STILL = 2800;
    const art = sheet(W, H), g0 = painter(art.getContext('2d'));
    const hits = sheet(STRIP, 2 * HALF), hp = hits.getContext('2d');
    const counts = new Uint16Array(STRIP * 2 * HALF), rows = new Float64Array(HALF);
    let both = true, count = 0, age = 0, due = 0, flights = [], said = '';
    {
      const {r, box, disc, poly, line} = g0;
      // Optical bench: a wooden rail with brass mounts.
      box(2, 199, 306, 7, '#8a4f36', '#c97f52', '#54281f');
      for (let x = 8; x < 300; x += 12) r(x, 201, 1, 3, '#54281f');
      for (const x of [20, 100, 241]) { box(x - 4, 190, 20, 10, '#c99a3e', '#ffe08a', '#87631f'); r(x + 4, 193, 4, 4, INK); }
      // Source: a brass lamp-housing with a nozzle.
      box(21, 118, 8, 74, '#6a5d86', '#a99cc8', '#332a4a'); box(12, 185, 26, 6, '#c99a3e', '#ffe08a', '#87631f');
      box(6, 87, 36, 32, '#2f63c4', '#8fb4ff', '#173a80');
      box(10, 82, 28, 6, '#f6f3ea', '#fff', '#9a93b8'); box(18, 76, 12, 7, '#c99a3e', '#ffe08a', '#87631f');
      box(41, 95, 8, 15, '#c99a3e', '#ffe08a', '#87631f'); r(48, 99, 3, 7, INK);
      disc(20, 102, 8, INK); disc(20, 102, 7, '#c99a3e'); disc(20, 102, 5, '#5a2e28'); disc(20, 102, 3, '#ffc45c'); r(18, 100, 2, 2, '#fff4d0');
      for (const x of [32, 36]) r(x, 94, 1, 17, '#173a80');
      // Screen frame.
      box(SX - 6, SY - 7, STRIP + 12, 2 * HALF + 14, '#d9d4ea', '#fff', '#8d86ae');
      r(SX - 2, SY - 2, STRIP + 4, 2 * HALF + 4, INK);
      box(SX + 17, SY + 2 * HALF + 6, 10, 6, '#6a5d86', '#a99cc8', '#332a4a');
      // Tally axis beside the screen.
      r(SX + STRIP + 9, SY, 1, 2 * HALF, '#77709a');
    }
    function wall(g) {
      const {r, box} = g;
      // Brick, with two slits lit at the edges.
      r(100, 9, 16, 183, INK);
      for (let y = 10, row = 0; y < 191; y += 6, row++) {
        r(101, y, 14, 5, row % 3 ? '#8e3b2e' : '#9c4533');
        r(101, y, 14, 1, '#c2664a');
        r(row % 2 ? 105 : 110, y, 1, 5, '#4e1f24');
        r(113, y + 1, 2, 4, '#5e2530');
      }
      box(98, 4, 20, 7, '#f6f3ea', '#fff', '#9a93b8');
      for (const [i, cy] of [[0, CY - 17], [1, CY + 17]]) {
        r(98, cy - 6, 20, 13, INK); r(99, cy - 5, 18, 2, '#f6f3ea'); r(99, cy + 4, 18, 2, '#9a93b8');
        if (i && !both) { // wooden shutter drawn across the lower slit
          box(95, cy - 8, 12, 17, '#b9713f', '#e6a366', '#7a4326'); r(99, cy - 6, 1, 13, '#7a4326'); r(103, cy - 6, 1, 13, '#7a4326'); r(96, cy - 1, 4, 3, '#ffe08a');
        } else {
          r(100, cy - 3, 16, 7, '#3a2038'); r(111, cy - 2, 6, 5, '#ffc45c'); r(114, cy - 1, 4, 3, '#fff4d0');
        }
      }
    }
    function clear() {
      hp.fillStyle = '#0d0a26'; hp.fillRect(0, 0, STRIP, 2 * HALF);
      counts.fill(0); rows.fill(0); count = 0; age = 0; due = .2; flights = [];
    }
    function land(y, x) {
      const row = min(2 * HALF - 1, floor(y + HALF)), i = row * STRIP + x, c = ++counts[i];
      hp.fillStyle = c > 2 ? '#fffdf2' : c > 1 ? '#ffe9a8' : '#ffc45c';
      hp.fillRect(x, row, 1, 1);
      rows[row >> 1]++; count++;
    }
    const spot = () => ({y: landing(both), x: 1 + floor(random() * (STRIP - 2))});
    function state(announce) {
      const formed = count > (both ? 260 : 160);
      const text = both
        ? (formed ? 'Both slits open. The dots are forming stripes.' : 'Both slits open. Single particles are landing, one spot each.')
        : (formed ? 'One slit closed. The dots gather in a broad patch, with no stripes.' : 'One slit closed. Single particles are landing, one spot each.');
      if ((text !== said || announce) && say(text, announce)) said = text;
    }
    function restart(announce) {
      clear();
      if (still()) while (count < STILL) { const s = spot(); land(s.y, s.x); }
      said = ''; state(announce);
    }
    restart(false);
    return {
      labels: [['Source', 24, 134], ['Two slits', 108, 214, 'slits'], ['Screen', 246, 214]],
      get line() { return said; },
      acts: [['slit', 'Close one slit', /close|open|slit/], ['again', 'Start again', /again|reset|restart/]],
      act(key) {
        if (key === 'slit') {
          both = !both;
          button('slit', both ? 'Close one slit' : 'Open both slits');
          this.tag('slits', both ? 'Two slits' : 'One slit');
        }
        restart(true);
      },
      wake() { if (still() && count < STILL) { while (count < STILL) { const s = spot(); land(s.y, s.x); } flights = []; state(false); } },
      step(dt) {
        age += dt;
        // Two a second at first, so each arrival can be seen; then much faster.
        const rate = count < TOTAL ? min(420, 2 * Math.exp(age / 1.9)) : 0;
        due += dt * rate;
        while (due >= 1) {
          due--;
          const s = spot();
          if (rate < 7) flights.push({...s, t: 0});
          else land(s.y, s.x);
        }
        flights = flights.filter(f => (f.t += dt) < 1.5 && !(f.t >= .85 && !f.done && (f.done = true, land(f.y, f.x), false)));
        state(false);
      },
      draw(g, frozen) {
        const {p, r, disc, glow} = g;
        p.drawImage(art, 0, 0);
        // Faint ripples: from the source to the wall, then from each open slit.
        const phase = frozen ? 0 : age * 14;
        const ring = (cx, cy, x0, x1, bright) => {
          for (let y = SY; y < SY + 2 * HALF; y += 2) for (let x = x0; x < x1; x += 2) {
            const d = sqrt((x - cx) ** 2 + (y - cy) ** 2);
            if (((d - phase) % 12 + 12) % 12 < 2.1) {
              const a = bright * max(0, 1 - d / 150);
              if (a > .03) r(x, y, 2, 2, `rgba(143,180,255,${a.toFixed(2)})`);
            }
          }
        };
        ring(50, CY, 52, 98, .3);
        ring(116, CY - 17, 118, SX - 8, .42);
        if (both) ring(116, CY + 17, 118, SX - 8, .42);
        wall(g);
        const rate = 2 * Math.exp(age / 1.9);
        const warm = frozen || rate >= 7 ? .5 : 0;
        if (warm && count < TOTAL) glow(51, CY, 9, '255,196,92', warm);
        for (const f of flights) {
          if (f.t < .35) { // the particle leaves the source
            const x = 51 + 48 * f.t / .35;
            r(x - 8, CY - 1, 5, 2, 'rgba(255,196,92,.35)'); glow(x, CY, 6, '255,196,92', .6); r(x - 2, CY - 2, 4, 4, '#fff4d0');
          } else if (f.t < .85) { // then travels on as a wave through every open slit
            const u = (f.t - .35) / .5;
            for (const cy of both ? [CY - 17, CY + 17] : [CY - 17]) {
              const rad = u * (SX - 122);
              for (let a = -1.35; a <= 1.35; a += 2 / max(rad, 2)) {
                const x = 117 + rad * cos(a), y = cy + rad * sin(a);
                if (y > SY && y < SY + 2 * HALF) r(x, y, 2, 2, `rgba(255,214,140,${.75 - .35 * u})`);
              }
            }
          }
        }
        p.drawImage(hits, SX, SY);
        for (const f of flights) if (f.done) { // one spot lights up
          const x = SX + f.x, y = SY + floor(f.y + HALF), k = (f.t - .85) / .65;
          glow(x, y, 9, '255,214,140', .7 * (1 - k));
          const d = 2 + round(k * 5), c = `rgba(255,244,208,${1 - k})`;
          r(x - d, y, 2, 1, c); r(x + d - 1, y, 2, 1, c); r(x, y - d, 1, 2, c); r(x, y + d - 1, 1, 2, c);
          r(x - 1, y - 1, 3, 3, '#fff4d0');
        }
        // Tally of where they landed: shape only.
        let top = 6;
        for (const v of rows) top = max(top, v);
        rows.forEach((v, i) => {
          const len = round(v / top * 24);
          if (len) { r(SX + STRIP + 10, SY + i * 2, len, 2, '#f47b45'); r(SX + STRIP + 9 + len, SY + i * 2, 1, 2, '#ffd9a3'); }
        });
      }
    };
  }

  /* ---------- Spec, build, check ---------- */
  const FLOOR = 184;
  // The part: a little windmill. A flawed one is missing a sail.
  function mill(g, x, y, sails, flawed, turn = 0) {
    const {r, box, poly, line, disc} = g;
    r(x - 9, y - 2, 19, 3, 'rgba(8,10,30,.4)');
    poly([[x - 7, y], [x + 8, y], [x + 5, y - 15], [x - 4, y - 15]], INK);
    poly([[x - 6, y - 1], [x + 7, y - 1], [x + 4, y - 14], [x - 3, y - 14]], '#b5533c');
    poly([[x - 6, y - 1], [x - 2, y - 1], [x - 1, y - 14], [x - 3, y - 14]], '#d9744f');
    r(x - 1, y - 6, 3, 5, '#4e1f24'); r(x - 1, y - 11, 3, 3, '#ffc45c');
    poly([[x - 5, y - 14], [x + 6, y - 14], [x + 1, y - 20], [x, y - 20]], INK);
    poly([[x - 3, y - 14], [x + 4, y - 14], [x + 1, y - 18], [x, y - 18]], '#4b416b');
    for (let i = 0; i < sails; i++) {
      const a = turn + PI / 4 + i * PI / 2;
      if (flawed && i === 3) { line(x, y - 16, x + round(cos(a) * 4), y - 16 + round(sin(a) * 4), '#f6f3ea'); continue; }
      const dx = cos(a), dy = sin(a), hx = x, hy = y - 16;
      line(hx, hy, round(hx + dx * 12), round(hy + dy * 12), INK, 3);
      for (let d = 4; d <= 11; d++) for (let s = 0; s <= 3; s++) r(hx + dx * d - dy * s, hy + dy * d + dx * s, 1.6, 1.6, d % 3 ? '#f6f3ea' : '#a9a3c8');
      line(hx, hy, round(hx + dx * 12), round(hy + dy * 12), '#c99a3e');
    }
    disc(x, y - 16, 2, INK); r(x - 1, y - 17, 2, 2, '#ffe08a');
  }

  function robot(g, x, facing, walk, pose, t) {
    const {r, box, disc} = g;
    const y = FLOOR + 14, bob = walk ? (floor(walk * 8) % 2) : 0, step = walk ? floor(walk * 8) % 4 : 0;
    r(x - 14, y - 2, 29, 4, 'rgba(8,10,30,.45)');
    // Legs and feet.
    for (const [dx, up] of [[-8, step === 1], [3, step === 3]]) {
      box(x + dx + 1, y - 10 - (up ? 2 : 0), 5, 8, '#77709a', '#a9a3c8');
      box(x + dx - 1 + facing, y - 4 - (up ? 2 : 0), 9, 5, '#2f63c4', '#8fb4ff', '#173a80');
    }
    const by = y - 25 - bob;
    box(x - 11, by, 23, 17, '#f6f3ea', '#fff', '#b3acd0');
    box(x - 7, by + 3, 15, 10, '#2f63c4', '#8fb4ff', '#173a80');
    r(x - 4, by + 6, 3, 3, pose === 'fail' ? '#f47b45' : '#ffc45c'); r(x + 2, by + 6, 4, 1, '#cfe0ff'); r(x + 2, by + 9, 3, 1, '#cfe0ff');
    // Head, with a lit visor that looks where it is going.
    const hy = by - 18 + (pose === 'read' ? 2 : 0);
    r(x - 2, hy + 14, 5, 4, '#55496e');
    r(x, hy - 6, 1, 6, '#c7cbe0'); disc(x, hy - 6, 2, '#f47b45'); r(x - 1, hy - 7, 1, 1, '#ffe0c0');
    box(x - 12, hy, 25, 15, '#f6f3ea', '#fff', '#b3acd0');
    box(x - 9 + facing * 2, hy + 3, 19, 9, '#1d1838', '#3a3458');
    const blink = (t % 3.4) < .14, ex = x + facing * 3;
    for (const dx of [-5, 3]) r(ex + dx, hy + (blink ? 7 : 5), 3, blink ? 1 : 4, pose === 'fail' ? '#ffb36e' : '#82fff3');
    box(x - 15, hy + 5, 4, 6, '#c99a3e', '#ffe08a'); box(x + 12, hy + 5, 4, 6, '#c99a3e', '#ffe08a');
    // Arms.
    const arm = (side, hx, hyy) => {
      g.line(x + side * 10, by + 4, hx, hyy, INK, 5); g.line(x + side * 10, by + 4, hx, hyy, '#c7cbe0', 3);
      box(hx - 3, hyy - 3, 6, 6, '#c99a3e', '#ffe08a', '#87631f');
    };
    if (pose === 'build') {
      const up = floor(t * 7) % 2;
      const hx = x + facing * 21, hh = by + (up ? -6 : 8);
      arm(-facing, x - facing * 14, by + 14);
      g.line(x + facing * 9, by + 4, hx, hh, INK, 5); g.line(x + facing * 9, by + 4, hx, hh, '#c7cbe0', 3);
      g.line(hx, hh, hx + facing * 7, hh - (up ? 8 : -1), INK, 4); g.line(hx, hh, hx + facing * 7, hh - (up ? 8 : -1), '#b9713f', 2);
      box(hx + facing * 7 - 4, hh - (up ? 12 : 3), 9, 6, '#8a90b0', '#fff', '#4b516e');
      box(hx - 3, hh - 3, 6, 6, '#c99a3e', '#ffe08a');
    } else if (pose === 'carry') {
      arm(facing, x + facing * 18, by + 9); arm(-facing, x - facing * 14, by + 13);
    } else if (pose === 'read') {
      arm(-1, x - 15, by + 6); arm(1, x + 14, by + 12);
    } else {
      arm(-1, x - 14, by + 13); arm(1, x + 14, by + 13);
    }
  }

  function workshopArt(g) {
    const {r, box, disc, line, path, poly, glow} = g;
    // Plank floor with a thick front edge.
    poly([[8, 172], [302, 172], [310, 201], [0, 201]], INK);
    poly([[9, 173], [301, 173], [308, 200], [2, 200]], '#6d3b36');
    for (const [y, c] of [[173, '#8a4f3c'], [180, '#7c4438'], [189, '#733e37']]) r(9 - (y - 173) / 4, y, 292 + (y - 173) / 2, 1, c);
    for (let i = 0; i < 40; i++) r(14 + i * 73 % 284, [174, 181, 190][i % 3], 1, [6, 8, 9][i % 3], '#44222b');
    r(2, 200, 306, 5, '#3f2030'); r(2, 200, 306, 1, '#b0704a'); r(4, 205, 302, 2, '#1d1030');
    box(2, 18, 306, 7, '#6d3b36', '#a5654a', '#44222b'); for (const x of [10, 130, 296]) r(x, 20, 2, 2, '#c7cbe0');
    box(26, 29, 52, 32, '#8a4f36', '#c97f52', '#54281f'); r(29, 32, 46, 26, '#24164f');
    r(29, 46, 46, 5, '#4a2466'); r(29, 51, 46, 7, '#26407a');
    disc(66, 38, 3, '#ffe9a8'); disc(68, 37, 3, '#24164f');
    for (const [x, y] of [[33, 35], [45, 37], [57, 34]]) r(x, y, 1, 1, '#f6f3ea');
    for (const [x, w, h] of [[31, 8, 11], [40, 7, 15], [48, 9, 9], [58, 7, 13], [66, 8, 8]]) {
      r(x, 51 - h, w, h, '#12092c'); r(x + 2, 49 - h, w - 4, 2, '#12092c'); r(x + 2, 54 - h, 2, 2, '#ffc45c'); r(x + w - 3, 46, 1, 2, '#ffc45c'); r(x + 2, 52, 2, 1, '#ffc45c'); r(x + 3, 55, 1, 1, '#f47b45');
    }
    r(51, 32, 2, 26, '#8a4f36'); box(23, 60, 58, 4, '#c98a54', '#f0b97c', '#86513a');
    path([[150, 25], [166, 34], [186, 39], [208, 39], [232, 34], [250, 25]], '#4b416b', 1);
    [[160, 31], [176, 37], [194, 40], [214, 39], [232, 35]].forEach(([x, y], i) => { glow(x, y + 3, 6, '255,196,92', .4); r(x - 1, y, 3, 2, '#55496e'); disc(x, y + 3, 1, i % 2 ? '#ffc45c' : '#ffe9a8'); });
    disc(285, 44, 12, INK); disc(285, 44, 11, '#c98a54'); disc(285, 44, 9, '#f6f3ea'); line(285, 44, 285, 38, INK); line(285, 44, 289, 46, INK); r(284, 43, 3, 3, '#f47b45');

    // Spec: a drafting desk with a blueprint of the windmill.
    for (const x of [14, 60]) box(x, 142, 6, 38, '#8a4f36', '#c97f52', '#54281f');
    box(14, 164, 52, 5, '#6d3b36', '#a5654a');
    box(8, 92, 62, 52, '#8a4f36', '#c97f52', '#54281f');
    r(12, 96, 54, 42, '#1d4fa8'); r(12, 96, 54, 1, '#8fb4ff'); r(12, 137, 54, 1, '#123474');
    for (let x = 18; x < 66; x += 8) r(x, 97, 1, 40, '#2a5cb8');
    for (let y = 103; y < 137; y += 8) r(13, y, 52, 1, '#2a5cb8');
    poly([[24, 134], [38, 134], [35, 118], [27, 118]], '#d8e6ff'); poly([[26, 133], [36, 133], [33, 120], [29, 120]], '#1d4fa8'); r(30, 127, 3, 6, '#d8e6ff');
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { line(31, 115, 31 + dx * 11, 115 + dy * 11, '#f6f3ea'); line(31 + dx * 5, 115 + dy * 5, 31 + dx * 5 - dy * 3, 115 + dy * 5 + dx * 3, '#f6f3ea'); line(31 + dx * 11, 115 + dy * 11, 31 + dx * 11 - dy * 3, 115 + dy * 11 + dx * 3, '#f6f3ea'); line(31 + dx * 5 - dy * 3, 115 + dy * 5 + dx * 3, 31 + dx * 11 - dy * 3, 115 + dy * 11 + dx * 3, '#f6f3ea'); }
    disc(31, 115, 2, '#fff');
    for (let y = 102; y < 126; y += 5) r(48, y, 14 - (y % 3) * 2, 2, '#b9d0ff');
    r(48, 129, 4, 4, '#ffc45c'); r(55, 129, 7, 2, '#b9d0ff');
    r(34, 93, 8, 5, '#c99a3e'); r(36, 93, 4, 2, '#ffe08a');
    box(10, 142, 58, 6, '#a5654a', '#d99a6a', '#6d3b36'); r(20, 140, 18, 3, '#ffc45c'); r(36, 140, 3, 3, '#f47b45'); box(50, 137, 10, 7, '#f6f3ea', '#fff', '#9a93b8');
    // Desk lamp.
    line(12, 92, 9, 76, INK, 4); line(9, 76, 22, 70, INK, 4); line(12, 92, 9, 76, '#c99a3e', 2); line(9, 76, 22, 70, '#c99a3e', 2);
    poly([[17, 68], [29, 64], [37, 77], [22, 82]], INK); poly([[19, 70], [28, 67], [34, 76], [23, 79]], '#2f8f5b'); line(20, 70, 27, 68, '#69d38b');
    r(25, 79, 10, 3, '#fff0b0'); poly([[25, 82], [36, 79], [58, 96], [22, 96]], 'rgba(255,214,110,.13)');
    // Build: pegboard with tools, hanging lamp, stout bench with a vice.
    box(96, 72, 70, 44, '#3b2a55', '#6a5390', '#231840');
    for (let y = 78; y < 112; y += 6) for (let x = 102; x < 162; x += 6) r(x, y, 1, 1, '#1a1033');
    box(102, 78, 16, 7, '#8a90b0', '#fff', '#4b516e'); box(108, 84, 4, 24, '#b9713f', '#e6a366', '#7a4326');
    disc(128, 82, 5, '#c7cbe0'); r(126, 77, 4, 5, '#3b2a55'); box(126, 85, 5, 22, '#c7cbe0', '#fff', '#70769a');
    poly([[137, 80], [160, 92], [158, 98], [137, 96]], INK); poly([[138, 82], [158, 93], [156, 96], [138, 94]], '#c7cbe0'); for (let i = 0; i < 5; i++) r(139 + i * 4, 95, 2, 2, '#c7cbe0'); box(134, 79, 7, 19, '#f47b45', '#ffb36e', '#a4492a');
    for (const x of [142, 150, 156]) { r(x, 101, 2, 9, '#c7cbe0'); r(x - 1, 108, 4, 6, x === 150 ? '#2f63c4' : '#d64a3a'); }
    r(132, 25, 1, 27, '#77709a'); poly([[124, 62], [141, 62], [136, 52], [129, 52]], INK); poly([[126, 61], [139, 61], [135, 54], [130, 54]], '#f47b45'); r(127, 62, 11, 3, '#fff0b0');
    poly([[126, 65], [139, 65], [166, 146], [100, 146]], 'rgba(255,214,110,.07)');
    for (const x of [102, 160]) box(x, 150, 8, 30, '#8a4f36', '#c97f52', '#54281f');
    box(106, 164, 58, 6, '#6d3b36', '#a5654a', '#44222b'); box(114, 154, 22, 11, '#c8434a', '#ff8a80', '#7e2533'); r(122, 156, 6, 2, '#ffe08a'); box(140, 157, 14, 8, '#2f8f5b', '#69d38b', '#1b5a39');
    box(96, 143, 76, 10, '#c98a54', '#f0b97c', '#86513a'); r(98, 149, 72, 1, '#86513a');
    box(160, 134, 12, 10, '#55496e', '#a99cc8', '#332a4a'); r(156, 137, 5, 3, '#c7cbe0'); r(155, 133, 2, 11, '#c7cbe0');
    // Check: an enamel gate with a dial and a signal lamp.
    for (const x of [190, 238]) { box(x, 108, 10, 70, '#2f63c4', '#8fb4ff', '#173a80'); box(x - 2, 174, 14, 7, '#55496e', '#a99cc8', '#332a4a'); for (let y = 130; y < 170; y += 12) r(x + 3, y, 3, 3, '#f6f3ea'); }
    box(186, 98, 66, 24, '#2f63c4', '#8fb4ff', '#173a80');
    r(188, 100, 62, 1, '#f6f3ea'); r(188, 119, 62, 1, '#f6f3ea'); for (const x of [191, 245]) { r(x, 104, 2, 2, '#f6f3ea'); r(x, 114, 2, 2, '#f6f3ea'); }
    disc(219, 111, 14, INK); disc(219, 111, 13, '#c99a3e'); disc(219, 111, 11, '#f6f3ea');
    for (let a = PI; a <= 2 * PI + .01; a += PI / 6) r(219 + 9 * cos(a), 112 + 9 * sin(a), 1, 1, INK);
    r(224, 115, 5, 2, '#2f8f5b'); r(210, 115, 5, 2, '#f47b45');
    box(212, 92, 14, 7, '#55496e', '#a99cc8', '#332a4a');
    box(204, 152, 30, 8, '#8a90b0', '#dfe3f3', '#4b516e'); box(214, 159, 10, 18, '#55496e', '#8d80ad', '#332a4a'); box(208, 175, 22, 6, '#6a5d86', '#a99cc8', '#332a4a');
    // Shelves for finished work.
    for (const y of [96, 134, 172]) { box(266, y, 42, 5, '#c98a54', '#f0b97c', '#86513a'); line(270, y + 5, 270, y + 11, '#86513a', 2); line(302, y + 5, 302, y + 11, '#86513a', 2); }
    for (const x of [266, 305]) r(x, 66, 3, 112, '#54281f');
  }

  const LINES = {
    read: 'The robot reads the spec: a windmill with four sails.',
    build: 'It builds the windmill at the bench.',
    check: 'The gate checks the windmill against the spec.',
    fail: 'The check failed: a sail is missing. The lamp turns orange.',
    back: 'It carries the windmill back to the bench.',
    fix: 'It adds the missing sail.',
    pass: 'The check passed. The lamp turns green.',
    shelve: 'The good windmill goes on the shelf.'
  };
  const AT = {desk: 80, bench: 96, gate: 188, shelf: 254};

  function loop(say) {
    const art = sheet(W, H);
    workshopArt(painter(art.getContext('2d')));
    // Each step is [name, seconds] or ['walk', destination, carrying].
    const plan = flawed => [
      ['walk', AT.desk], ['read', 1.3], ['walk', AT.bench], ['build', 2.2], ['walk', AT.gate, true], ['check', 1.5],
      ...(flawed ? [['fail', 1.2], ['walk', AT.bench, true, 'back'], ['fix', 1.8], ['walk', AT.gate, true], ['check', 1.5]] : []),
      ['pass', 1], ['walk', AT.shelf, true], ['shelve', .8]
    ];
    let queue = plan(false), now = null, t = 0, clock = 0, x = AT.desk, facing = -1, runs = 0;
    let part = null, lamp = '', shelf = 2, flawed = false, place = null;
    function begin() {
      if (!queue.length) { runs++; flawed = runs % 3 === 1; queue = plan(flawed); }
      now = queue.shift(); t = 0;
      const [name, , carrying, tag] = now;
      if (name === 'walk') {
        if (carrying) { place = 'hand'; say(LINES[tag || (now[1] === AT.shelf ? 'shelve' : 'check')]); }
      } else if (LINES[name]) say(LINES[name]);
      if (name === 'read') { lamp = ''; facing = -1; place = null; part = null; }
      if (name === 'build') { place = 'bench'; part = {sails: 0, broken: flawed}; facing = 1; }
      if (name === 'fix') { place = 'bench'; facing = 1; lamp = 'orange'; }
      if (name === 'check') { place = 'gate'; facing = 1; lamp = 'check'; }
      if (name === 'fail') lamp = 'orange';
      if (name === 'pass') { lamp = 'green'; place = 'gate'; }
      if (name === 'shelve') { place = null; part = null; shelf = shelf % 3 + 1; }
    }
    begin();
    // A complete frame for reduced motion and the pause control.
    function pose(bad) {
      flawed = bad; queue = []; part = {sails: 4, broken: bad}; lamp = bad ? 'orange' : 'green'; t = 0; shelf = bad ? 2 : 3;
      if (bad) { x = 150; facing = -1; place = 'hand'; now = ['walk', AT.bench, true, 'back']; }
      else { x = AT.gate; facing = 1; place = 'gate'; now = ['pass', 1]; }
    }
    return {
      labels: [['Spec', 39, 213], ['Build', 134, 213], ['Check', 219, 213]],
      line: 'The robot reads the spec, builds a windmill at the bench and checks it against the spec.',
      acts: [['good', 'Send a good part', /good/], ['flawed', 'Send a flawed part', /flaw|bad/]],
      act(key) {
        const bad = key === 'flawed';
        if (still()) {
          pose(bad);
          say(bad ? 'The check failed: a sail is missing. The lamp is orange and the robot carries the windmill back to the bench.'
            : 'The check passed. The lamp is green and the windmill is ready for the shelf.', true);
          return;
        }
        flawed = bad; runs++;
        queue = plan(bad).slice(2); lamp = ''; part = null; place = null;
        begin();
        say(bad ? 'A flawed windmill is next. The check will fail and the robot will take it back to the bench.'
          : 'A good windmill is next. It should pass the check and go on the shelf.', true);
      },
      wake() { if (still()) pose(flawed && lamp === 'orange'); },
      step(dt) {
        clock += dt; t += dt;
        const [name, arg] = now;
        if (name === 'walk') {
          const d = arg - x;
          if (abs(d) <= 62 * dt) { x = arg; begin(); }
          else { facing = d > 0 ? 1 : -1; x += facing * 62 * dt; }
          return;
        }
        if (name === 'build') part.sails = min(4, floor(t / arg * 5));
        if (name === 'fix' && t > arg * .65) part.broken = false;
        if (t >= arg) begin();
      },
      draw(g, frozen) {
        const {p, r, disc, line, glow} = g;
        p.drawImage(art, 0, 0);
        const name = now[0], time = frozen ? 1 : clock;
        // Gauge needle and signal lamp.
        let a = -PI * .75 + .06 * sin(time * 2);
        if (name === 'check') a = -PI / 2 + sin(t * 9) * .9 * max(0, 1 - t / now[1]) + (part?.broken && t > now[1] * .7 ? -.7 : 0);
        if (lamp === 'green') a = -PI * .2;
        if (lamp === 'orange') a = -PI * .8;
        line(219, 112, round(219 + 9 * cos(a)), round(112 + 9 * sin(a)), '#c8434a', 1); disc(219, 112, 1, INK);
        const colour = lamp === 'green' ? ['#4fe08a', '#d8ffe4', '80,240,140'] : lamp === 'orange' ? ['#ff8a3c', '#ffe0c0', '255,138,60'] : ['#3a3458', '#77709a', null];
        if (colour[2]) glow(219, 85, 24, colour[2], .5);
        disc(219, 86, 8, INK); disc(219, 86, 7, colour[0]); disc(217, 83, 2, colour[1]); r(211, 90, 17, 4, '#55496e'); r(211, 90, 17, 1, '#a99cc8');
        if (name === 'check') { // a scanning beam
          const y = 126 + abs((t * 40) % 48 - 24);
          r(200, y, 38, 2, 'rgba(130,255,243,.75)'); r(200, y - 3, 38, 8, 'rgba(130,255,243,.12)');
        }
        // Finished windmills.
        const spots = [[287, 172], [287, 134], [287, 96]];
        for (let i = 0; i < shelf; i++) mill(g, spots[i][0], spots[i][1], 4, false, i === shelf - 1 ? 0 : time * (.6 + i * .3));
        const sails = part ? part.sails : 0, broken = !!part?.broken && name !== 'build';
        if (part && place === 'bench') mill(g, 138, 143, sails, broken);
        if (part && place === 'gate') mill(g, 219, 152, 4, broken);
        const walking = name === 'walk' && !frozen;
        const carrying = place === 'hand' && part;
        robot(g, round(x), facing, walking ? clock : 0, carrying ? 'carry' : name === 'fix' ? 'build' : name === 'shelve' ? 'idle' : name, time);
        if (carrying) mill(g, round(x) + facing * 21, 187, 4, broken);
        if ((name === 'build' || name === 'fix') && floor(clock * 7) % 2 === 0) {
          for (const [dx, dy] of [[-5, -7], [6, -9], [9, -2], [-8, -1], [2, -13]]) { r(128 + dx, 136 + dy, 2, 2, '#fff0b0'); r(128 + dx / 2, 136 + dy / 2, 1, 1, '#f47b45'); }
        }
        if (name === 'pass') for (let i = 0; i < 5; i++) { const sx = 196 + i * 12, sy = 134 + (i % 2) * 14 - (frozen ? 0 : t * 8); r(sx - 2, sy, 5, 1, '#d8ffe4'); r(sx, sy - 2, 1, 5, '#d8ffe4'); }
      }
    };
  }

  /* ---------- Shared stage, buttons, clock ---------- */
  const factories = {circuit, slit, loop};
  const items = new Map();
  let raf = 0;
  function paint(item) {
    const {low, screen, pen, scene} = item;
    low.clearRect(0, 0, W, H);
    scene.draw(item.g, still());
    pen.clearRect(0, 0, screen.width, screen.height);
    pen.imageSmoothingEnabled = false;
    pen.drawImage(item.sheet, 0, 0, screen.width, screen.height);
  }
  // Show each drawing pixel as a whole number of device pixels. In the rare
  // width where that would waste more than a sixth of the column, draw one step
  // larger and let the browser fit it down.
  function fit(item) {
    const dpr = devicePixelRatio || 1, room = item.root.clientWidth * dpr;
    if (!room) return;
    let k = max(1, floor(room / W + .001)), css = W * k / dpr, exact = true;
    if (css < item.root.clientWidth * .92 || W * k > room + 1) {
      exact = false; k = ceil(room / W); css = min(item.root.clientWidth, W * 2);
    }
    item.screen.width = W * k; item.screen.height = H * k;
    item.stage.style.width = css + 'px';
    item.screen.classList.toggle('fitted', !exact);
    paint(item);
  }
  let last = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 31) return;
    const dt = last ? min(.1, (now - last) / 1000) : 0;
    last = now;
    for (const item of items.values()) if (item.visible) { item.scene.step(dt); paint(item); }
  }
  function sync() {
    cancelAnimationFrame(raf); raf = 0; last = 0;
    for (const item of items.values()) { if (still()) item.scene.wake?.(); if (item.visible) paint(item); }
    if (!still() && !document.hidden && !gallery?.open && [...items.values()].some(item => item.visible)) raf = requestAnimationFrame(frame);
  }
  if (pause && reduce.matches) pause.checked = true;

  labs.forEach(root => {
    const factory = factories[root.dataset.lab], screen = root.querySelector('canvas');
    const controls = root.querySelector('.lab-controls'), words = root.querySelector('.lab-say');
    const pen = screen?.getContext('2d');
    if (!factory || !pen) return;
    const low = sheet(W, H), lp = low.getContext('2d');
    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    screen.before(stage); stage.append(screen);
    // Only button presses are read aloud; the running narration stays quiet.
    words?.setAttribute('aria-live', 'off');
    const voice = document.createElement('p');
    voice.className = 'lab-voice'; voice.setAttribute('aria-live', 'polite');
    root.append(voice);
    let spoken = -Infinity;
    const say = (text, announce) => {
      if (announce) spoken = performance.now();
      else if (performance.now() - spoken < 2600) return false; // let a button's sentence stay readable
      if (words && words.textContent !== text) words.textContent = text;
      if (announce) { voice.textContent = ''; setTimeout(() => { voice.textContent = text; }, 60); }
      return true;
    };
    const buttons = {};
    const button = (key, label) => { if (buttons[key]) buttons[key].textContent = label; };
    const item = {root, stage, screen, pen, sheet: low, low: lp, g: painter(lp), visible: false};
    const scene = factory(say, button);
    item.scene = scene;
    const tags = {};
    for (const [text, x, y, id] of scene.labels) {
      const tag = document.createElement('span');
      tag.className = 'lab-tag'; tag.textContent = text; tag.setAttribute('aria-hidden', 'true');
      tag.style.left = x / W * 100 + '%'; tag.style.top = y / H * 100 + '%';
      stage.append(tag);
      if (id) tags[id] = tag;
    }
    scene.tag = (id, text) => { if (tags[id]) tags[id].textContent = text; };
    if (controls) {
      const present = [...controls.querySelectorAll('button')];
      scene.acts.forEach(([key, label, pattern], i) => {
        let el = present.find(b => (b.dataset.act || '').toLowerCase() === key)
          || present.find(b => pattern.test((b.dataset.act + ' ' + b.textContent).toLowerCase()));
        if (!el) { el = document.createElement('button'); el.type = 'button'; el.dataset.act = key; el.textContent = label; controls.append(el); }
        buttons[key] = el;
        el.addEventListener('click', () => { scene.act(key); paint(item); });
      });
      controls.hidden = false;
    }
    if (words) words.textContent = scene.line;
    items.set(root, item);
    fit(item);
  });

  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => {
      for (const e of entries) items.get(e.target).visible = e.isIntersecting;
      sync();
    });
    for (const root of items.keys()) seen.observe(root);
  } else for (const item of items.values()) item.visible = true;
  if ('ResizeObserver' in window) {
    const sized = new ResizeObserver(entries => { for (const e of entries) fit(items.get(e.target)); });
    for (const root of items.keys()) sized.observe(root);
  }
  pause?.addEventListener('change', sync);
  reduce.addEventListener('change', () => setTimeout(sync));
  document.addEventListener('visibilitychange', sync);
  // canal.js flips the pause control on Escape without a change event.
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setTimeout(sync); });
  if (gallery) new MutationObserver(sync).observe(gallery, {attributes: true, attributeFilter: ['open']});
  sync();
  window.townLab = {intensity, landing}; // for checking the physics
})();
