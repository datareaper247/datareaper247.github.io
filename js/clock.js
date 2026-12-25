// The town keeps Almere time: the hero tells it, and turns to night by it.

const TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Amsterdam',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// The painting is a sunset, so only the hours well after it change anything.
const NIGHT_FROM = 21;
const NIGHT_UNTIL = 6;

/** The time in Almere as "HH:MM". */
export const almereTime = date => TIME.format(date);

/** Whether it is night in Almere at `date`. */
export function isNight(date) {
  const hour = Number(almereTime(date).slice(0, 2));
  return hour >= NIGHT_FROM || hour < NIGHT_UNTIL;
}

export function townClock() {
  const clock = document.querySelector('#clock');
  if (!clock) return;
  const hero = clock.closest('.hero');
  const tell = () => {
    const now = new Date();
    clock.querySelector('time').textContent = almereTime(now);
    clock.hidden = false;
    hero?.classList.toggle('night', isNight(now));
  };
  tell();
  setInterval(tell, 30_000);
}
