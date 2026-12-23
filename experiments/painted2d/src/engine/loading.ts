/** The curtain while art loads: a glowing shard and a thin line of progress. It only appears when a load takes a moment. */
import { assets } from './assets';

const css = `
#curtain { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; pointer-events: none; opacity: 0; transition: opacity .35s;
  background: radial-gradient(120% 70% at 50% 46%, #1b1c40, #0a0a1c 60%, #05060c); }
#curtain.on { opacity: 1; }
#curtain > div { display: grid; justify-items: center; gap: 26px; }
#curtain svg { width: 58px; height: 84px; overflow: visible; filter: drop-shadow(0 0 16px #ffce7a90); animation: hang 2.6s ease-in-out infinite alternate; }
#curtain .line { width: 150px; height: 2px; background: #ffe6a824; border-radius: 2px; overflow: hidden; }
#curtain .line i { display: block; height: 100%; width: 100%; background: linear-gradient(90deg, #c8842c, #ffe9b0); transform-origin: 0 50%; transform: scaleX(0); transition: transform .25s; }
#curtain p { margin: 0; font: 600 14px Cinzel, serif; letter-spacing: .14em; color: #ecd9ab; text-shadow: 0 1px 8px #000; }
@keyframes hang { from { transform: translateY(5px) } to { transform: translateY(-5px) } }`;

let box: HTMLElement | null = null;
let fill: HTMLElement;
let label: HTMLElement;

function make() {
  const st = document.createElement('style');
  st.textContent = css;
  document.head.append(st);
  box = document.createElement('div');
  box.id = 'curtain';
  box.innerHTML = `<div><svg viewBox="0 0 58 84"><defs><linearGradient id="cg" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="#ffc764"/><stop offset="1" stop-color="#a04a5e"/></linearGradient></defs>
    <path d="M30 0 52 30 34 84 6 40Z" fill="url(#cg)"/><path d="M30 0 27 40 6 40Z" fill="#fff" opacity=".35"/><path d="M27 40 52 30 34 84Z" fill="#5a1c50" opacity=".28"/></svg><p></p><div class="line"><i></i></div></div>`;
  document.body.append(box);
  fill = box.querySelector('i')!;
  label = box.querySelector('p')!;
}

/** Shows the curtain while `job` runs, if it takes longer than a blink. */
export async function curtain<T>(name: string, job: Promise<T>, wait = 260): Promise<T> {
  if (!box) make();
  const from = { ...assets.traffic };
  let on = false;
  const t0 = performance.now();
  const timer = setInterval(() => {
    if (!on && performance.now() - t0 > wait) {
      on = true;
      label.textContent = name;
      box!.classList.add('on');
    }
    const asked = assets.traffic.asked - from.asked;
    fill.style.transform = `scaleX(${asked ? (assets.traffic.done - from.done) / asked : 0})`;
  }, 60);
  try {
    return await job;
  } finally {
    clearInterval(timer);
    box!.classList.remove('on');
  }
}
