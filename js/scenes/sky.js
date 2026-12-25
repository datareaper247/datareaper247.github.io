// Above and around the town: stars, the sun's glow, a shooting star, fireflies
// and, in winter, snow.

export function paintStars(pen, t) {
  for (let i = 0; i < 46; i++) {
    const x = Math.round(520 + ((i * 347.3) % 1220));
    const y = Math.round(10 + ((i * 83.7) % 150));
    const alpha = Math.max(0, Math.sin(t * (0.7 + (i % 5) * 0.23) + i * 2.4)) ** 3;
    if (alpha < 0.05) continue;
    pen.fillStyle = `rgba(255,240,214,${alpha.toFixed(2)})`;
    pen.fillRect(x - 1, y - 4, 3, 11);
    pen.fillRect(x - 5, y, 11, 3);
  }
}

export function paintSunGlow(pen, t) {
  const glow = pen.createRadialGradient(1067, 360, 70, 1067, 360, 200 + 18 * Math.sin(t * 0.8));
  glow.addColorStop(0, 'rgba(255,170,90,.20)');
  glow.addColorStop(1, 'rgba(255,120,90,0)');
  pen.save();
  pen.globalCompositeOperation = 'lighter';
  pen.fillStyle = glow;
  pen.fillRect(850, 150, 440, 280);
  pen.restore();
}

/** One every seven seconds. */
export function paintShootingStar(pen, t) {
  const since = (t + 5.2) % 7;
  if (since >= 1.1) return;
  const u = since / 1.1;
  const x = 1560 - u * 560;
  const y = 25 + u * 170;
  for (let k = 0; k < 22; k++) {
    pen.fillStyle = `rgba(255,236,205,${((1 - k / 22) * (1 - u)).toFixed(2)})`;
    pen.fillRect(Math.round(x + k * 9), Math.round(y - k * 2.7), k < 3 ? 6 : 4, k < 3 ? 6 : 3);
  }
}

export function paintFireflies(pen, t) {
  for (let i = 0; i < 22; i++) {
    const home = i < 12 ? 110 + ((i * 53) % 520) : 1460 + ((i * 41) % 290);
    const x = Math.round(home + 18 * Math.sin(t * 0.5 + i * 1.7));
    const y = Math.round(610 + ((i * 29) % 70) - 26 * Math.sin(t * 0.37 + i * 0.9));
    const alpha = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 3.1);
    pen.fillStyle = `rgba(255,214,110,${(alpha * 0.22).toFixed(2)})`;
    pen.fillRect(x - 4, y - 4, 11, 11);
    pen.fillStyle = `rgba(255,240,160,${alpha.toFixed(2)})`;
    pen.fillRect(x, y, 3, 3);
  }
}

export function paintSnow(pen, t, width, height) {
  for (let i = 0; i < 120; i++) {
    const size = 3 + (i % 3);
    const x = Math.round((i * 149.7 + 14 * Math.sin(t * 0.6 + i) + t * (5 + (i % 7))) % width);
    const y = Math.round((i * 83.3 + t * (22 + (i % 9) * 5)) % height);
    pen.fillStyle = `rgba(245,240,255,${(0.35 + 0.15 * (i % 4)).toFixed(2)})`;
    pen.fillRect(x, y, size, size);
  }
}
