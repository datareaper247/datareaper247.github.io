// The town after dark: a moon, more stars and brighter windows, laid over the
// graded painting (nightart.js).

// Lit windows on the painting: [x, y, width, height].
export const WINDOWS = [
  [1421, 352, 18, 45],
  [1453, 348, 18, 49],
  [1486, 345, 22, 52],
  [1451, 283, 16, 30],
  [1421, 437, 18, 50],
  [1455, 436, 18, 52],
  [1489, 434, 20, 52],
  [1646, 312, 20, 58],
  [1614, 245, 14, 32],
  [1662, 431, 24, 100],
  [1730, 450, 30, 82],
  [505, 450, 15, 34],
  [535, 448, 17, 36],
  [587, 466, 12, 42],
  [610, 478, 13, 32],
  [642, 500, 15, 40],
];
const STARS = [
  [690, 60],
  [782, 132],
  [905, 34],
  [1006, 118],
  [1102, 62],
  [1012, 330],
  [1120, 372],
  [1165, 150],
  [1287, 46],
  [1352, 120],
  [1530, 70],
  [1622, 36],
  [730, 190],
  [1412, 176],
];
// Above where the sun set, so that the light on the water has a source.
const MOON = {x: 1066, y: 296, r: 40, block: 4};

// A crescent in the painting's own pixel size.
function paintMoon(pen) {
  const {x, y, r, block} = MOON;
  const halo = pen.createRadialGradient(x, y, r, x, y, r * 3);
  halo.addColorStop(0, 'rgba(206,214,255,.2)');
  halo.addColorStop(1, 'rgba(206,214,255,0)');
  pen.fillStyle = halo;
  pen.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  for (let dy = -r; dy < r; dy += block) {
    for (let dx = -r; dx < r; dx += block) {
      const [cx, cy] = [dx + block / 2, dy + block / 2];
      if (Math.hypot(cx, cy) > r || Math.hypot(cx - 17, cy + 9) < r * 0.92) continue;
      pen.fillStyle = cx < -r * 0.6 ? '#fff6dc' : '#f1dfc4';
      pen.fillRect(x + dx, y + dy, block, block);
    }
  }
}

export function paintNight(pen, image, t) {
  paintMoon(pen);
  STARS.forEach(([x, y], i) => {
    const size = i % 3 ? 4 : 6;
    pen.fillStyle = `rgba(255,244,220,${(0.6 + 0.4 * Math.sin(t * 0.9 + i * 2.3)).toFixed(2)})`;
    pen.fillRect(x, y, size, size);
  });
  pen.save();
  pen.globalCompositeOperation = 'lighter';
  for (const [x, y, width, height] of WINDOWS) {
    pen.globalAlpha = 0.5;
    pen.drawImage(image, x, y, width, height, x, y, width, height);
    pen.globalAlpha = 1;
    const [cx, cy] = [x + width / 2, y + height / 2];
    const spill = pen.createRadialGradient(cx, cy, 0, cx, cy, height);
    spill.addColorStop(0, 'rgba(255,170,80,.14)');
    spill.addColorStop(1, 'rgba(255,170,80,0)');
    pen.fillStyle = spill;
    pen.fillRect(cx - height, cy - height, 2 * height, 2 * height);
  }
  pen.restore();
}
