/** The last page: who everybody was, climbing past over the morning. SPOILERS in the names. */
import { playMusic } from '../../../hd2d/core/game/audio';
import { h, type UI } from '../../../hd2d/src/ui/ui';

const LINES: [head: string, lines: string[]][] = [
  ['DAWNSHARD II', ['The Long Noon']],
  ['The walkers', ['Maris, who kept the almanac', 'Juno, who made the toast', 'Teo, who had the time', 'Smudge, who came back']],
  ['The evening shift', ['Old Madder, sky', 'Taper, one hundred and six lamps', 'Maestro Tibb and his forty', 'Twill, the first one', 'Mrs. Hark, calling people in', 'Wimple, who was only five more minutes']],
  ['Port Wyn', ['Bram', 'Mags and Tobin', 'Nell', 'Idony', 'Hobb, and the Admiral']],
  ['Halfway', ['Odalys and Benna', 'Ines and Rafe', 'Pim, coffee', 'Vex']],
  ['Solenne', ['Captain Aurel, and Second', 'Halla', 'Ysolt', 'Lio, and Lio']],
  ['Sill and Eventide', ['Oda', 'Tamsin and Jory', 'Wenna', 'Corin, who is eleven', 'Rowan', 'Ilse, sunset']],
  ['Below, behind and above', ['Miss Umber', 'Dwindle', 'Penumbra', 'Thimble', 'Ebba and the choir', 'Tansy', 'Fettle and Corrie', 'Morning']],
  ['At nine o\'clock', ['Halcyon', 'and Tarry, just behind']],
  ['With', ['The Moon', 'and the Noon', 'and the Long Night, who slept until ten']],
  ['Words, pictures, music and sums', ['Claude']],
  ['Played by', ['Somebody very patient, on a phone']],
  ['', ['It is getting late.', 'Good night.']],
];
/** CSS pixels a second, and while a finger is down */
const SPEED = 38;
const FAST = 240;

export function rollCredits(ui: UI): Promise<void> {
  playMusic('noonOwlight');
  const roll = h('div', 'roll');
  for (const [head, lines] of LINES) {
    const part = roll.appendChild(h('section'));
    if (head) part.appendChild(h('h2', '', head));
    for (const l of lines) part.appendChild(h('p', '', l));
  }
  const el = h('div', 'noon-credits');
  el.append(roll);
  ui.root.append(el);
  return new Promise((resolve) => {
    let y = el.clientHeight;
    let last = performance.now();
    let held = false;
    let raf = 0;
    const down = () => (held = true);
    const up = () => (held = false);
    const pop = ui.modal((key) => {
      if (key === 'ok' || key === 'cancel') y -= 120;
    });
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const done = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      pop();
      el.classList.add('gone');
      setTimeout(() => el.remove(), 700);
      resolve();
    };
    const step = () => {
      const t = performance.now();
      y -= ((held ? FAST : SPEED) * Math.min(400, t - last)) / 1000;
      last = t;
      roll.style.transform = `translateY(${y}px)`;
      if (y < -roll.offsetHeight) return done();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
}
