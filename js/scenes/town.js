// The home page hero: an evening on the canal.
import {isNight} from '../clock.js';
import {paintLamps, paintRipples} from './effects.js';
import {grade, nightArt} from './nightart.js';
import {paintNight, WINDOWS} from './nightsky.js';
import {paintFireflies, paintShootingStar, paintSnow, paintStars, paintSunGlow} from './sky.js';
import {loadSprites, paintFlock, paintLaunch} from './traffic.js';
import {windFarm} from './wind.js';

const LAMPS = [
  [821, 484, 20],
  [1360, 460, 24],
  [1687, 448, 27],
  [1109, 531, 14],
  [925, 96, 4],
  [1198, 43, 3],
  [767, 32, 3],
];
// What keeps its own light at night: each lamp's lantern, and the windows.
const LIT = [...LAMPS.slice(0, 4).map(([x, y, r]) => [x - 0.8 * r, y - r, 1.6 * r, 2 * r, true]), ...WINDOWS];

const moonlit = ink =>
  `#${ink.slice(1).replace(/../g, pair =>
    Math.round(parseInt(pair, 16) * 0.55)
      .toString(16)
      .padStart(2, '0'),
  )}`;
const WINTER_MONTHS = [11, 0, 1];

export async function town(pen, image, width, height) {
  const sunset = {art: image, turbines: windFarm(image)};
  const sprites = await loadSprites();
  let dusk; // the night painting and sprites, made when first needed

  function afterDark() {
    if (dusk) return dusk;
    const art = nightArt(image, LIT);
    const graded = sprites && {launch: grade(sprites.launch), gulls: grade(sprites.gulls)};
    dusk = {art, turbines: windFarm(art, moonlit), sprites: graded};
    return dusk;
  }
  const winter = WINTER_MONTHS.includes(new Date().getMonth());
  const water = {x: 0, y: 700, width, depth: height - 700, sway: 5.7};

  function paintTraffic(t, {gulls, launch}) {
    // Two flocks, staggered so one crosses the lit sky as the other leaves.
    paintFlock(pen, gulls, t, {width, offset: 1120, speed: 66, altitude: 201, birds: 6, size: 1});
    paintFlock(pen, gulls, t, {width, offset: 2177, speed: 66, altitude: 257, birds: 4, size: 0.78});
    // Two distant launches pass in the opposite direction to the near one.
    const passage = 320 + t * 28;
    const far = {direction: -1};
    paintLaunch(pen, launch, t, {
      ...far,
      centre: width + 100 - ((passage + width / 2 + 100) % (width + 200)),
      water: 725,
      width: 100,
    });
    paintLaunch(pen, launch, t, {
      ...far,
      centre: width + 100 - (passage % (width + 200)),
      water: 755,
      width: 132,
    });
    paintLaunch(pen, launch, t, {
      centre: ((1170 + t * 38) % (width + 250)) - 125,
      water: 823,
      width: 210,
      direction: 1,
      cargo: true,
    });
  }

  // Asking the clock once a minute is plenty.
  let night = isNight(new Date());
  setInterval(() => (night = isNight(new Date())), 60_000);

  return t => {
    const {art, turbines, sprites: fleet = sprites} = night ? afterDark() : sunset;
    // At night the canvas also covers the sunset's own picture and tint.
    pen.canvas.style.zIndex = night ? '1' : '';
    if (night) pen.drawImage(art, 0, 0);
    paintStars(pen, t);
    if (!night) paintSunGlow(pen, t);
    paintShootingStar(pen, t);
    turbines(pen, t);
    paintRipples(pen, art, t, water);
    paintLamps(pen, art, t, LAMPS);
    if (night) paintNight(pen, image, t);
    if (winter) paintSnow(pen, t, width, height);
    else paintFireflies(pen, t);
    if (fleet) paintTraffic(t, fleet);
  };
}
