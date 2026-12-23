/**
 * The storybook's own sound: the live game's tunes (`SONGS`, unchanged) on soft acoustic instruments, and effects of
 * paper, wood and small bells. The build swaps this file in for every import of `src/game/audio.ts`, so it has the same
 * exports. Nothing is a recording: each note, drum and effect is calculated once into an AudioBuffer (`render*`, plain
 * maths) and kept; playing one costs a buffer source and a gain. The room is one convolver for everything.
 */
import { SONGS, type Song, type sfx as originalSfx } from '../../../../src/game/audio';

export { SONGS };
export type { Song };

type Sfx = Parameters<typeof originalSfx>[0];
type Chan = 'lead' | 'harm' | 'bass' | 'drum';
const CHANS: Chan[] = ['lead', 'harm', 'bass', 'drum'];
const TAU = Math.PI * 2;

// ------------------------------------------------------------- reading the songs

const NOTE: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function midi(n: string): number {
  const m = /^([a-g])(#|b)?(\d)$/.exec(n);
  return m ? NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12 : 0;
}
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Part {
  at: Map<number, { note: string; len: number }>;
  steps: number;
}
function parse(s: string | undefined): Part {
  const at: Part['at'] = new Map();
  let steps = 0;
  for (const tok of (s ?? '').split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [note, l] = tok.split(':');
    const len = Number(l ?? 1);
    if (note !== '.') at.set(steps, { note, len });
    steps += len;
  }
  return { at, steps };
}

// ------------------------------------------------------------- the bench: plain maths into arrays

/** a small seeded random, so every phone hears the same instruments */
function dice(seed: number) {
  let s = Math.imul(seed, 1640531527) | 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return s * 2.3283064365386963e-10 + 0.5;
  };
}

interface Sound {
  data: Float32Array<ArrayBuffer>;
  rate: number;
  /** seconds: the part to hold while a note lasts */
  loop?: [number, number];
}

/** Loudness as an ear (and a phone's speaker) has it: the loudest 120 ms, with the deep end counting for less. */
function loudness(d: Float32Array, rate: number): number {
  const win = Math.floor(rate * 0.12);
  const k = Math.exp((-TAU * 180) / rate);
  let low = 0;
  let all = 0;
  let high = 0;
  let best = 0;
  for (let i = 0, n = 0; i < d.length; i++) {
    low = low * k + d[i] * (1 - k);
    const h = d[i] - low;
    all += d[i] * d[i];
    high += h * h;
    if (++n === win || i === d.length - 1) {
      best = Math.max(best, Math.sqrt(Math.sqrt(all * high) / win));
      all = high = n = 0;
    }
  }
  return best;
}
function scale(d: Float32Array, k: number) {
  for (let i = 0; i < d.length; i++) d[i] *= k;
}
/** Even loudness, with peaks rounded off below `top` (a crackle or a pluck can lose its spike and sound the same). */
function level(d: Float32Array, rate: number, to: number, top: number) {
  let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  scale(d, Math.min(to / (loudness(d, rate) || 1), (2 * top) / (peak || 1)));
  const knee = top * 0.6;
  for (let i = 0; i < d.length; i++) {
    const a = Math.abs(d[i]);
    if (a > knee) d[i] = Math.sign(d[i]) * (knee + (top - knee) * Math.tanh((a - knee) / (top - knee)));
  }
}

/** Rings: each partial a decaying sine, `[frequency, strength, seconds to fade by 60 dB]`. */
function ring(d: Float32Array, rate: number, t: number, partials: [number, number, number][], vol: number, attack = 0.001) {
  const from = Math.floor(t * rate);
  const soft = Math.max(1, Math.floor(attack * rate));
  for (const [f, a, t60] of partials) {
    if (f > rate * 0.45) continue;
    const r = Math.pow(10, -3 / (t60 * rate));
    const c = 2 * r * Math.cos((TAU * f) / rate);
    const rr = r * r;
    let y1 = 0;
    let y0 = a * vol * Math.sin((TAU * f) / rate);
    const end = Math.min(d.length, from + Math.floor(t60 * 1.3 * rate));
    for (let i = from + 1, n = 1; i < end; i++, n++) {
      d[i] += n < soft ? (y0 * n) / soft : y0;
      const y = c * y0 - rr * y1;
      y1 = y0;
      y0 = y;
    }
  }
}

/** Air: noise through a band that may slide from `f0` to `f1`, swelling for `rise` seconds, then fading (`fall` false: held). */
function air(d: Float32Array, rate: number, rnd: () => number, t: number, dur: number, f0: number, f1: number, q: number, vol: number, rise = 0.002, fall = true, shape?: (x: number) => number) {
  const from = Math.floor(t * rate);
  const n = Math.min(d.length - from, Math.floor(dur * rate));
  let lo = 0;
  let band = 0;
  let g = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    if (i % 32 === 0) g = 2 * Math.sin((Math.PI * Math.min(rate / 6.5, f0 * Math.pow(f1 / f0, x))) / rate);
    const hi = rnd() * 2 - 1 - lo - band / q;
    band += g * hi;
    lo += g * band;
    const s = i / rate;
    let env = s < rise ? s / rise : 1;
    if (s >= rise && fall) {
      // near enough to a power of 2.4, without a power for each sample
      const y = 1 - (s - rise) / Math.max(0.001, dur - rise);
      env = y * y * (0.6 + 0.4 * y);
    }
    if (shape) env *= shape(x);
    d[from + i] += band * env * vol;
  }
}

/** Paper: a scatter of tiny dry crackles over a breath of air; `from`..`to` crackles a second. */
function paper(d: Float32Array, rate: number, rnd: () => number, t: number, dur: number, from: number, to: number, bright: number, vol: number) {
  air(d, rate, rnd, t, dur, bright * 0.7, bright * 1.15, 0.7, vol * 0.22, dur * 0.35);
  for (let s = 0; s < dur; ) {
    const x = s / dur;
    const v = vol * (0.25 + 0.75 * rnd() * rnd()) * Math.sin(Math.PI * Math.min(1, 0.12 + x * 0.88));
    air(d, rate, rnd, t + s, 0.004 + rnd() * 0.012, bright * (0.6 + rnd() * 0.7), bright * 0.6, 1.2, v, 0.0006);
    s += (0.4 + rnd() * 1.2) / (from + (to - from) * x);
  }
}

/** A knuckle on wood. */
function knock(d: Float32Array, rate: number, rnd: () => number, t: number, f: number, vol: number) {
  ring(d, rate, t, [[f, 1, 0.13], [f * 2.31, 0.5, 0.07], [f * 3.9, 0.28, 0.04], [f * 6.1, 0.12, 0.025]], vol, 0.0008);
  air(d, rate, rnd, t, 0.012, f * 4, f * 3, 1, vol * 0.35, 0.0005);
}
/** Something soft and heavy. */
function thump(d: Float32Array, rate: number, rnd: () => number, t: number, f: number, vol: number, t60 = 0.28) {
  const from = Math.floor(t * rate);
  const n = Math.min(d.length - from, Math.floor(t60 * 1.2 * rate));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const s = i / rate;
    ph += (TAU * f * (1 + 1.1 * Math.exp(-s / 0.018))) / rate;
    const env = Math.min(1, s / 0.002) * Math.pow(10, (-3 * s) / t60);
    d[from + i] += vol * env * (Math.sin(ph) + 0.22 * Math.sin(2 * ph + 0.4) + 0.1 * Math.sin(3 * ph));
  }
  air(d, rate, rnd, t, 0.035, f * 9, f * 4, 0.8, vol * 0.3, 0.001);
}
const BELL = (f: number, t60: number): [number, number, number][] => [[f, 1, t60], [f * 2.003, 0.28, t60 * 0.6], [f * 3.01, 0.13, t60 * 0.35], [f * 5.4, 0.07, t60 * 0.15]];

// ------------------------------------------------------------- instruments

interface Bowed {
  kind: 'held';
  /** strength of harmonic k of a note at f Hz */
  tone(k: number, f: number): number;
  /** players, each a little apart, as beats in the 1 second loop */
  voices: number[];
  /** vibrato: depth in cents, Hz (a whole number, so the loop closes) */
  vib: number;
  rate: number;
  breath: number;
  attack: number;
  release: number;
  /** how far a held note sinks after its attack, and how fast */
  sus: number;
  sink: number;
}
interface Plucked {
  kind: 'plucked';
  /** where it is plucked, how fast the overtones fall away at the start, and how much is lost on each trip along the string */
  at: number;
  dark: number;
  loss: number;
  /** seconds a middle C rings */
  ring: number;
  body: number;
  release: number;
}
interface Struck {
  kind: 'struck';
  partials: [number, number, number][];
  ring: number;
  click: number;
  release: number;
}
type Maker = Bowed | Plucked | Struck;

const bump = (f: number, at: number, wide: number) => Math.exp(-Math.pow((f - at) / wide, 2));
const held = (o: Partial<Bowed> & Pick<Bowed, 'tone'>): Bowed => ({ kind: 'held', voices: [0], vib: 5, rate: 5, breath: 0, attack: 0.05, release: 0.12, sus: 0.8, sink: 0.35, ...o });
const bow = (k: number, f: number, soft: number) => (Math.pow(k, -1.15) * (0.75 + 0.7 * bump(k * f, 480, 260) + 0.5 * bump(k * f, 1500, 600))) / (1 + Math.pow((k * f) / soft, 3));

const MAKERS = {
  flute: held({ tone: (k, f) => [0, 1, 0.42 * Math.min(1, 700 / f), 0.16, 0.06, 0.03, 0.012][k] ?? 0, vib: 9, breath: 0.05, attack: 0.05, release: 0.13, sus: 0.86 }),
  ocarina: held({ tone: (k) => [0, 1, 0.06, 0.11, 0.015, 0.02][k] ?? 0, vib: 6, rate: 5, breath: 0.035, attack: 0.045, release: 0.11, sus: 0.85 }),
  viol: held({ tone: (k, f) => bow(k, f, 2300), voices: [0, 2], vib: 11, rate: 5, breath: 0.012, attack: 0.06, release: 0.16, sus: 0.82 }),
  strings: held({ tone: (k, f) => bow(k, f, 1700), voices: [0, -1, 2], vib: 7, rate: 5, breath: 0.012, attack: 0.14, release: 0.4, sus: 0.9 }),
  choir: held({ tone: (k, f) => (Math.pow(k, -0.8) * (0.25 + bump(k * f, 520, 190) + 0.6 * bump(k * f, 900, 220) + 0.16 * bump(k * f, 2600, 500))) / (1 + Math.pow((k * f) / 3200, 4)), voices: [0, -1, 2], vib: 13, rate: 5, breath: 0.02, attack: 0.17, release: 0.45, sus: 0.92 }),
  cello: held({ tone: (k, f) => bow(k, f, 1300) * (k === 1 ? 0.8 : 1), voices: [0, 1], vib: 6, rate: 5, breath: 0.01, attack: 0.07, release: 0.2, sus: 0.75 }),
  /** short strokes of several low strings, for the fights */
  spicc: held({ tone: (k, f) => bow(k, f, 1700) * (k === 1 ? 0.75 : 1), voices: [0, -1, 1], vib: 0, breath: 0.03, attack: 0.016, release: 0.13, sus: 0.38, sink: 0.13 }),
  harp: { kind: 'plucked', at: 0.42, dark: 1.5, loss: 0.32, ring: 2.6, body: 0.05, release: 0.45 },
  lute: { kind: 'plucked', at: 0.17, dark: 1.05, loss: 0.42, ring: 1.7, body: 0.16, release: 0.2 },
  upright: { kind: 'plucked', at: 0.3, dark: 1.15, loss: 0.5, ring: 1.5, body: 0.12, release: 0.12 },
  box: { kind: 'struck', partials: [[1, 1, 1], [2.0, 0.16, 0.6], [4.02, 0.12, 0.3], [6.24, 0.1, 0.16], [9.7, 0.04, 0.08]], ring: 2.2, click: 0.05, release: 0.6 },
  celesta: { kind: 'struck', partials: [[1, 1, 1], [2.0, 0.3, 0.7], [3.0, 0.1, 0.45], [4.0, 0.16, 0.3]], ring: 1.8, click: 0.03, release: 0.4 },
  glass: { kind: 'struck', partials: [[1, 1, 1], [1.003, 0.5, 0.9], [2.32, 0.22, 0.5], [4.25, 0.1, 0.3]], ring: 2.6, click: 0.01, release: 0.7 },
} satisfies Record<string, Maker>;
export type Inst = keyof typeof MAKERS;

const SR = 24000;
const NOTE_LEVEL = 0.12;

/** One note of one instrument. Held ones have a 0.5 s start (the vibrato comes in) and a 1 s loop with no seam. */
export function renderNote(inst: Inst, note: number): Sound {
  const m: Maker = MAKERS[inst];
  const f = hz(note);
  const rnd = dice(note * 31 + inst.length * 7 + inst.charCodeAt(0));
  if (m.kind === 'held') {
    const head = Math.round(SR * 0.5);
    // close to 1 s, but a whole number of the note's own cycles
    const cycles = Math.round(f);
    const loop = Math.round((cycles / f) * SR);
    const n = head + loop;
    // one bright cycle and one mellow one; the note leans on the bright one at its start and with the vibrato
    const size = 1024;
    const table = new Float32Array(size + 1);
    const mellow = new Float32Array(size + 1);
    for (let k = 1; k <= 40 && k * f < 7500; k++) {
      const a = m.tone(k, f);
      if (a < 0.0005) continue;
      const p = k === 1 ? 0 : rnd() * TAU;
      for (let i = 0; i <= size; i++) {
        const s = a * Math.sin((TAU * k * i) / size + p);
        table[i] += s;
        mellow[i] += s / (1 + 0.22 * (k - 1));
      }
    }
    const d = new Float32Array(n);
    m.voices.forEach((off, v) => {
      const step = (cycles + off) / loop;
      // together as the note starts; the others stand further back, so they colour it and never cancel it
      const lag = head * step - v * 0.1;
      const vol = v ? 0.32 : 1;
      const vibStep = ((m.rate + (v % 2)) / loop) * TAU;
      // cents as a swing of the phase, in cycles
      const depth = (Math.pow(2, m.vib / 1200) - 1) * ((step * SR) / (m.rate * TAU));
      // the vibrato's sine as a turning pair, cheaper than a sine for each sample
      const turnC = Math.cos(vibStep);
      const turnS = Math.sin(vibStep);
      let w = Math.sin(-head * vibStep + v * 2);
      let wc = Math.cos(-head * vibStep + v * 2);
      for (let i = 0; i < n; i++) {
        const j = i - head;
        const grow = j >= 0 ? 1 : (i / head) * (i / head);
        const nw = w * turnC + wc * turnS;
        wc = wc * turnC - w * turnS;
        w = nw;
        let p = j * step + lag + depth * grow * w;
        p = (p + 1000 - ((p + 1000) | 0)) * size;
        const q = p | 0;
        const fr = p - q;
        const b = j >= 0 ? 0.35 + 0.12 * w : 0.35 + 0.12 * w * grow + 0.4 * (1 - grow) * Math.min(1, i / 1500);
        d[i] += vol * (b * (table[q] + (table[q + 1] - table[q]) * fr) + (1 - b) * (mellow[q] + (mellow[q + 1] - mellow[q]) * fr));
      }
    });
    if (m.breath) {
      const a = new Float32Array(n);
      air(a, SR, rnd, 0, n / SR, Math.max(500, f * 1.6), Math.max(500, f * 1.6), 1.2, 1, 0.02, false);
      // the end is folded into the start of the loop so the seam is silent
      const x = 3000;
      for (let i = 0; i < x; i++) a[n - x + i] = a[n - x + i] * Math.cos((i / x) * (Math.PI / 2)) + a[head - x + i] * Math.sin((i / x) * (Math.PI / 2));
      let peak = 0;
      for (let i = head; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
      for (let i = 0; i < n; i++) d[i] += a[i] * m.breath * peak * (1 + 2.5 * Math.exp(-i / 1400));
    }
    level(d, SR, NOTE_LEVEL, 0.4);
    return { data: d, rate: SR, loop: [head / SR, n / SR] };
  }
  if (m.kind === 'plucked') {
    // Karplus-Strong: one cycle of string shape goes round a delay, losing its overtones first
    const rate = 32000;
    const t60 = Math.max(0.7, m.ring * Math.pow(261 / f, 0.45));
    const n = Math.floor(rate * Math.min(3.2, t60 * 0.85));
    const d = new Float32Array(n);
    // a short string goes round so often that it must lose less each time
    const loss = m.loss * Math.min(1, Math.pow(330 / f, 0.8));
    const period = rate / f - loss;
    let size = Math.floor(period);
    let frac = period - size;
    if (frac < 0.2) {
      size--;
      frac++;
    }
    const ap = (1 - frac) / (1 + frac);
    const line = new Float32Array(size);
    for (let k = 1; k < size / 2 && k * f < 9000; k++) {
      const a = (Math.abs(Math.sin(k * Math.PI * m.at)) + 0.03) * Math.pow(k, -m.dark);
      const p = rnd() * TAU;
      for (let i = 0; i < size; i++) line[i] += a * Math.sin((TAU * k * i) / size + p);
    }
    const g = Math.pow(10, -3 / (f * t60));
    let last = 0;
    let x1 = 0;
    let y1 = 0;
    for (let i = 0, p = 0; i < n; i++) {
      const x = line[p];
      const lp = g * ((1 - loss) * x + loss * last);
      last = x;
      const y = ap * lp + x1 - ap * y1;
      x1 = lp;
      y1 = y;
      line[p] = y;
      if (++p === size) p = 0;
      d[i] = x * Math.min(1, i / 60) * Math.min(1, (n - i) / 2400);
    }
    if (m.body) {
      let peak = 0;
      for (let i = 0; i < 2000; i++) peak = Math.max(peak, Math.abs(d[i]));
      ring(d, rate, 0, [[118, 1, 0.12], [213, 0.7, 0.09], [396, 0.4, 0.05]], peak * m.body * 2, 0.002);
      air(d, rate, rnd, 0, 0.018, 2200, 900, 0.8, peak * m.body * 0.6);
    }
    level(d, rate, NOTE_LEVEL, 0.4);
    return { data: d, rate };
  }
  const rate = 32000;
  const t60 = Math.max(0.8, m.ring * Math.pow(523 / f, 0.35));
  const d = new Float32Array(Math.floor(rate * t60 * 0.9));
  ring(d, rate, 0, m.partials.map(([r, a, t]) => [r * f, a, t * t60]), 1, 0.0015);
  air(d, rate, rnd, 0, 0.01, 4500, 3000, 1, m.click);
  for (let i = 0; i < 2000; i++) d[d.length - 1 - i] *= i / 2000;
  level(d, rate, NOTE_LEVEL, 0.4);
  return { data: d, rate };
}

/** Drums by kit; each has three takes, so a pattern never sounds stamped. */
type Kit = 'soft' | 'hand' | 'deep' | 'forge' | 'clock';
export function renderDrum(kit: Kit, k: string, take: number): Sound {
  const rate = 32000;
  const rnd = dice(k.charCodeAt(0) * 13 + take * 101 + kit.length);
  const v = 1 + (take - 1) * 0.03;
  const make = (secs: number, to: number, top: number, f: (d: Float32Array<ArrayBuffer>) => void): Sound => {
    const data = new Float32Array(Math.floor(rate * secs));
    f(data);
    level(data, rate, to, top);
    return { data, rate };
  };
  if (k === 'k') {
    if (kit === 'deep')
      return make(1.1, 0.13, 0.42, (d) => {
        thump(d, rate, rnd, 0, 62 * v, 1, 0.95);
        ring(d, rate, 0, [[109 * v, 0.4, 0.5], [158 * v, 0.28, 0.32], [231 * v, 0.16, 0.2]], 1, 0.002);
      });
    if (kit === 'clock') return make(0.2, 0.05, 0.3, (d) => knock(d, rate, rnd, 0, 300 * v, 1));
    return make(0.6, 0.1, 0.34, (d) => {
      thump(d, rate, rnd, 0, 86 * v, 1, 0.42);
      ring(d, rate, 0, [[143 * v, 0.45, 0.3], [205 * v, 0.3, 0.2], [292 * v, 0.18, 0.13]], 1, 0.0015);
    });
  }
  if (k === 's') {
    if (kit === 'deep')
      return make(0.4, 0.085, 0.32, (d) => {
        ring(d, rate, 0, [[176 * v, 1, 0.22], [283 * v, 0.6, 0.15], [421 * v, 0.4, 0.1]], 0.8, 0.001);
        air(d, rate, rnd, 0, 0.09, 1900, 1300, 0.8, 0.5);
      });
    if (kit === 'forge')
      return make(0.9, 0.045, 0.3, (d) => {
        ring(d, rate, 0, [[1180 * v, 1, 0.7], [1911 * v, 0.5, 0.45], [2870 * v, 0.3, 0.3]], 0.6, 0.001);
        knock(d, rate, rnd, 0, 420, 0.8);
      });
    if (kit === 'hand')
      return make(0.25, 0.06, 0.4, (d) => {
        knock(d, rate, rnd, 0, 390 * v, 0.7);
        air(d, rate, rnd, 0, 0.07, 1500, 1100, 0.9, 0.5);
      });
    // brushes: a swish that leans into the beat
    return make(0.3, 0.05, 0.35, (d) => {
      air(d, rate, rnd, 0, 0.24, 2600, 3600, 0.6, 0.5, 0.035);
      air(d, rate, rnd, 0.012, 0.06, 1700, 1400, 0.8, 0.7, 0.004);
      ring(d, rate, 0.012, [[188 * v, 0.5, 0.12]], 0.6);
    });
  }
  if (kit === 'clock') return make(0.15, 0.035, 0.25, (d) => knock(d, rate, rnd, 0, (take % 2 ? 880 : 740) * v, 1));
  // a shaker: seeds arriving over a few hundredths of a second
  return make(0.16, 0.022, 0.2, (d) => {
    air(d, rate, rnd, 0, 0.1, 4300, 4700, 1.1, 0.5, 0.022);
    for (let i = 0; i < 9; i++) air(d, rate, rnd, rnd() * 0.045, 0.008, 4600, 4200, 2, 0.6 * rnd(), 0.0005);
  });
}

// ------------------------------------------------------------- who plays what

interface Player {
  inst: Inst;
  vol?: number;
  /** pluck a long note again every so many steps, by turns an octave higher */
  roll?: number;
  /** semitones */
  up?: number;
}
interface Score {
  lead: Player[];
  harm?: Player[];
  bass: Player[];
  kit?: Kit;
  drums?: number;
  /** set by measurement, so that every song sits between -20 and -16 dB */
  vol: number;
  room?: number;
}
const harpRoll: Player = { inst: 'harp', roll: 4, vol: 0.6 };
const luteRoll: Player = { inst: 'lute', roll: 4, vol: 0.55 };
const up: Player[] = [{ inst: 'upright' }];
const cello: Player[] = [{ inst: 'cello', vol: 0.8 }];
const low: Player[] = [{ inst: 'spicc' }];

const DEFAULT: Score = { lead: [{ inst: 'flute' }], harm: [{ inst: 'strings', vol: 0.5 }], bass: up, kit: 'soft', vol: 1 };
const SCORES: Record<string, Score> = {
  title: { lead: [{ inst: 'box' }], harm: [{ inst: 'harp', vol: 0.42 }], bass: cello, vol: 1.49, room: 1.4 },
  town: { lead: [{ inst: 'harp' }, { inst: 'viol', vol: 0.4 }], harm: [{ inst: 'strings', vol: 0.5 }], bass: up, kit: 'soft', vol: 1.25 },
  field: { lead: [{ inst: 'flute' }], harm: [{ inst: 'strings', vol: 0.42 }, { ...harpRoll, vol: 0.45 }], bass: up, kit: 'soft', vol: 1 },
  harbor: { lead: [{ inst: 'ocarina' }], harm: [{ ...luteRoll, vol: 0.8 }], bass: up, kit: 'hand', drums: 0.8, vol: 1.11 },
  tower: { lead: [{ inst: 'celesta' }], harm: [{ inst: 'harp', vol: 0.42 }], bass: cello, kit: 'hand', drums: 0.6, vol: 1.59, room: 1.4 },
  dungeon: { lead: [{ inst: 'ocarina', vol: 0.9 }], harm: [{ inst: 'lute', vol: 0.55 }], bass: cello, kit: 'hand', drums: 0.7, vol: 1.09, room: 1.7 },
  sea: { lead: [{ inst: 'flute' }], harm: [{ inst: 'strings', vol: 0.45 }, { ...luteRoll, vol: 0.4 }], bass: up, kit: 'soft', drums: 0.8, vol: 1.09 },
  cinder: { lead: [{ inst: 'viol' }], harm: [luteRoll], bass: cello, kit: 'hand', drums: 0.7, vol: 1.3 },
  caldera: { lead: [{ inst: 'viol' }], harm: [{ inst: 'strings', vol: 0.5 }], bass: low, kit: 'deep', drums: 0.7, vol: 1.25 },
  mine: { lead: [{ inst: 'lute', vol: 1.35 }], harm: [{ inst: 'strings', vol: 0.45 }], bass: [{ inst: 'upright', vol: 0.75 }], kit: 'forge', drums: 0.7, vol: 1.38, room: 1.5 },
  greyfen: { lead: [{ inst: 'viol', vol: 0.95 }], harm: [{ ...harpRoll, vol: 0.55 }], bass: cello, kit: 'soft', drums: 0.6, vol: 1.36, room: 1.2 },
  morvane: { lead: [{ inst: 'viol' }], harm: [{ inst: 'choir', vol: 0.65 }], bass: low, kit: 'deep', vol: 1.16, room: 1.3 },
  longnight: { lead: [{ inst: 'ocarina', vol: 0.95 }], harm: [{ inst: 'choir', vol: 0.45 }], bass: cello, kit: 'soft', drums: 0.6, vol: 1.1, room: 1.5 },
  frostmarch: { lead: [{ inst: 'flute' }, { inst: 'celesta', vol: 0.4 }], harm: [{ inst: 'choir', vol: 0.45 }], bass: cello, kit: 'soft', drums: 0.6, vol: 1.09, room: 1.5 },
  tidewell: { lead: [{ inst: 'harp' }, { inst: 'ocarina', vol: 0.45 }], harm: [{ inst: 'strings', vol: 0.45 }], bass: up, kit: 'hand', drums: 0.7, vol: 1.26 },
  archive: { lead: [{ inst: 'glass' }], harm: [{ inst: 'choir', vol: 0.5 }], bass: cello, kit: 'deep', drums: 0.5, vol: 1.53, room: 1.9 },
  cullet: { lead: [{ inst: 'glass' }], harm: [harpRoll], bass: up, kit: 'soft', drums: 0.6, vol: 1.4, room: 1.3 },
  mirrors: { lead: [{ inst: 'celesta' }], harm: [{ inst: 'strings', vol: 0.45 }], bass: cello, kit: 'clock', drums: 0.6, vol: 1.29, room: 1.8 },
  dawnforge: { lead: [{ inst: 'viol' }], harm: [{ inst: 'strings', vol: 0.5 }], bass: [{ inst: 'upright' }, { inst: 'spicc', vol: 0.5 }], kit: 'forge', vol: 1.07, room: 1.2 },
  forgewyrm: { lead: [{ inst: 'viol' }, { inst: 'celesta', vol: 0.35 }], harm: [{ inst: 'choir', vol: 0.6 }], bass: low, kit: 'deep', vol: 1.17 },
  vesper: { lead: [{ inst: 'viol', vol: 0.95 }], harm: [harpRoll], bass: up, kit: 'soft', drums: 0.7, vol: 1.35, room: 1.2 },
  manor: { lead: [{ inst: 'box' }], harm: [{ inst: 'strings', vol: 0.45 }], bass: up, kit: 'clock', drums: 0.6, vol: 1.64, room: 1.6 },
  nursery: { lead: [{ inst: 'box' }], harm: [{ inst: 'choir', vol: 0.35 }], bass: cello, vol: 1.57, room: 1.5 },
  crypt: { lead: [{ inst: 'cello' }], harm: [{ inst: 'choir', vol: 0.55 }], bass: cello, kit: 'deep', drums: 0.6, vol: 1.2, room: 2 },
  lastlight: { lead: [{ inst: 'choir', vol: 0.95 }], harm: [luteRoll], bass: up, kit: 'hand', drums: 0.7, vol: 1.42 },
  duskhold: { lead: [{ inst: 'viol' }], harm: [{ inst: 'choir', vol: 0.5 }], bass: low, kit: 'deep', drums: 0.7, vol: 1.14, room: 1.5 },
  sleepless: { lead: [{ inst: 'box' }], harm: [{ inst: 'strings', vol: 0.4 }], bass: cello, kit: 'clock', vol: 1.56, room: 1.8 },
  lastkeeper: { lead: [{ inst: 'viol' }, { inst: 'strings', vol: 0.4 }], harm: [{ inst: 'choir', vol: 0.65 }], bass: low, kit: 'deep', vol: 1.17, room: 1.2 },
  lanterns: { lead: [{ inst: 'flute', vol: 0.95 }], harm: [harpRoll], bass: up, kit: 'soft', drums: 0.6, vol: 1.18, room: 1.2 },
  siege: { lead: [{ inst: 'viol' }], harm: [{ inst: 'strings', vol: 0.5 }], bass: low, kit: 'deep', drums: 0.85, vol: 1.24 },
  battle: { lead: [{ inst: 'viol' }, { inst: 'flute', vol: 0.4 }], harm: [{ inst: 'lute', vol: 0.55 }], bass: low, kit: 'hand', vol: 1.17, room: 0.8 },
  boss: { lead: [{ inst: 'viol' }, { inst: 'cello', up: -12, vol: 0.45 }], harm: [{ inst: 'choir', vol: 0.65 }], bass: low, kit: 'deep', drums: 0.8, vol: 1.13 },
  victory: { lead: [{ inst: 'flute' }, { inst: 'lute', vol: 0.6 }], harm: [{ inst: 'harp', vol: 0.65 }], bass: up, kit: 'hand', vol: 1.15 },
  gameover: { lead: [{ inst: 'box' }], bass: cello, vol: 1.55, room: 1.7 },
};

// ------------------------------------------------------------- effects

const FX_RATE = 44100;
type Paint = (d: Float32Array<ArrayBuffer>, r: number, rnd: () => number) => void;
const bells = (notes: number[], gap: number, t60: number, vol = 1): Paint => (d, r) => notes.forEach((f, i) => ring(d, r, i * gap, BELL(f, t60), vol * (0.8 + 0.05 * i), 0.002));
const and = (...p: Paint[]): Paint => (d, r, rnd) => p.forEach((q) => q(d, r, rnd));
/** a small bright sweep of bells hung in the wind */
const chimes = (from: number, n: number, over: number, vol: number, t = 0): Paint => (d, r, rnd) => {
  const scale5 = [0, 2, 4, 7, 9];
  for (let i = 0; i < n; i++) ring(d, r, t + (over * (i + rnd() * 0.5)) / n, BELL(hz(from + 12 * Math.floor(i / 5) + scale5[i % 5]), 0.9), vol * (0.5 + rnd() * 0.5), 0.002);
};

interface Effect {
  secs: number;
  /** loudest moment (see `loudness`), and the peak it may not pass */
  to: number;
  top: number;
  room: number;
  paint: Paint;
}
const e = (secs: number, to: number, room: number, paint: Paint, top = 0.62): Effect => ({ secs, to, top, room, paint });
const EFFECTS: Record<Sfx, Effect> = {
  cursor: e(0.09, 0.05, 0.1, (d, r, n) => paper(d, r, n, 0, 0.07, 130, 70, 3600, 1), 0.3),
  confirm: e(0.3, 0.09, 0.2, (d, r, n) => {
    paper(d, r, n, 0, 0.1, 160, 90, 3300, 0.7);
    knock(d, r, n, 0.025, 520, 0.5);
    knock(d, r, n, 0.095, 780, 0.55);
  }, 0.45),
  cancel: e(0.3, 0.085, 0.2, (d, r, n) => {
    knock(d, r, n, 0, 560, 0.5);
    knock(d, r, n, 0.075, 370, 0.6);
    paper(d, r, n, 0.05, 0.16, 90, 160, 2500, 0.6);
  }, 0.45),
  bump: e(0.25, 0.085, 0.15, (d, r, n) => (thump(d, r, n, 0, 105, 0.8, 0.16), knock(d, r, n, 0.002, 235, 0.45)), 0.5),
  step: e(0.08, 0.02, 0.1, (d, r, n) => (air(d, r, n, 0, 0.05, 1500, 900, 0.8, 0.6, 0.006), paper(d, r, n, 0.006, 0.05, 160, 60, 2600, 0.4)), 0.12),
  hit: e(0.42, 0.2, 0.25, (d, r, n) => {
    thump(d, r, n, 0, 120, 0.7, 0.18);
    paper(d, r, n, 0, 0.26, 420, 120, 2700, 1.5);
    air(d, r, n, 0, 0.09, 2100, 900, 0.7, 1);
  }),
  crit: e(0.75, 0.25, 0.4, (d, r, n) => {
    air(d, r, n, 0, 0.09, 700, 3200, 1, 0.6, 0.07);
    thump(d, r, n, 0.06, 88, 1, 0.34);
    paper(d, r, n, 0.06, 0.46, 620, 130, 3000, 1.8);
    air(d, r, n, 0.06, 0.12, 2600, 800, 0.7, 1.2);
    ring(d, r, 0.06, BELL(1175, 0.5), 0.22);
  }),
  enemyHit: e(0.45, 0.19, 0.25, (d, r, n) => {
    thump(d, r, n, 0, 92, 1, 0.28);
    knock(d, r, n, 0.004, 260, 0.5);
    paper(d, r, n, 0.01, 0.2, 260, 90, 2100, 1);
  }),
  miss: e(0.34, 0.085, 0.3, (d, r, n) => air(d, r, n, 0, 0.3, 700, 2600, 1.6, 1, 0.12), 0.4),
  fire: e(0.95, 0.17, 0.35, (d, r, n) => {
    air(d, r, n, 0, 0.8, 380, 1200, 0.8, 1.1, 0.16);
    air(d, r, n, 0.05, 0.6, 1500, 2600, 0.7, 0.4, 0.2);
    paper(d, r, n, 0.12, 0.7, 60, 110, 2900, 1.1);
    thump(d, r, n, 0.1, 75, 0.5, 0.4);
  }),
  ice: e(1.1, 0.14, 0.7, (d, r, n) => {
    for (let i = 0; i < 9; i++) ring(d, r, i * 0.04 + n() * 0.015, [[1900 + i * 210 + n() * 160, 1, 0.45], [(1900 + i * 210) * 2.42, 0.25, 0.2]], 0.4 + n() * 0.3);
    air(d, r, n, 0, 0.5, 5200, 3600, 1.2, 0.16, 0.08);
    paper(d, r, n, 0.25, 0.2, 140, 60, 4800, 0.4);
  }, 0.6),
  bolt: e(0.95, 0.2, 0.45, (d, r, n) => {
    paper(d, r, n, 0, 0.09, 900, 700, 4600, 1.7);
    air(d, r, n, 0.05, 0.1, 5200, 1200, 0.7, 1.4);
    thump(d, r, n, 0.08, 66, 0.9, 0.6);
    air(d, r, n, 0.09, 0.7, 420, 160, 0.7, 0.9, 0.02, true, (x) => 0.6 + 0.4 * Math.sin(x * 70) * Math.sin(x * 23));
  }),
  dark: e(1.05, 0.15, 0.7, (d, r, n) => {
    air(d, r, n, 0, 0.95, 900, 180, 1.8, 1, 0.3);
    ring(d, r, 0.05, [[98, 1, 0.9], [103.8, 0.9, 0.9], [147, 0.5, 0.7], [196, 0.45, 0.6], [311, 0.3, 0.5]], 0.6, 0.16);
  }),
  holy: e(2, 0.15, 1, and(bells([1047, 1319, 1568, 2093, 2637], 0.06, 1.3, 0.6), (d, r, n) => air(d, r, n, 0, 0.7, 2500, 5000, 1.5, 0.08, 0.3)), 0.6),
  heal: e(1.8, 0.14, 0.9, and(bells([784, 988, 1175, 1568], 0.085, 1.2, 0.7), (d, r, n) => air(d, r, n, 0, 0.55, 900, 2200, 1.4, 0.12, 0.25)), 0.6),
  buff: e(1.2, 0.13, 0.7, and(chimes(69, 8, 0.32, 0.6), (d, r, n) => air(d, r, n, 0, 0.42, 500, 2400, 1.3, 0.4, 0.28)), 0.6),
  ko: e(0.95, 0.17, 0.4, (d, r, n) => {
    // crumpled up, and it falls
    paper(d, r, n, 0, 0.42, 380, 60, 2100, 1.3);
    air(d, r, n, 0.05, 0.4, 1500, 350, 1.2, 0.6, 0.06);
    thump(d, r, n, 0.42, 78, 1, 0.32);
    paper(d, r, n, 0.44, 0.12, 200, 60, 1700, 0.5);
  }),
  chest: e(1.7, 0.15, 0.7, (d, r, n) => {
    knock(d, r, n, 0, 330, 0.9);
    knock(d, r, n, 0.07, 250, 0.7);
    [523, 659, 784, 1047].forEach((f, i) => ring(d, r, 0.17 + i * 0.075, BELL(f, 1), 0.55 + i * 0.05, 0.002));
  }, 0.6),
  door: e(0.5, 0.13, 0.4, (d, r, n) => {
    knock(d, r, n, 0, 300, 0.4);
    air(d, r, n, 0.02, 0.2, 500, 900, 2.5, 0.35, 0.1);
    thump(d, r, n, 0.17, 98, 0.9, 0.24);
    knock(d, r, n, 0.172, 205, 0.6);
  }, 0.6),
  encounter: e(1, 0.2, 0.5, (d, r, n) => {
    // pages flying past, then a deep drum
    for (let i = 0; i < 7; i++) paper(d, r, n, i * 0.055, 0.07, 240, 120, 2300 + i * 260, 0.8 + i * 0.12);
    air(d, r, n, 0, 0.46, 500, 3000, 1.1, 0.7, 0.36);
    thump(d, r, n, 0.42, 72, 1.3, 0.55);
    ring(d, r, 0.42, [[146, 0.4, 0.4], [219, 0.25, 0.25]], 1);
  }),
  levelup: e(2.6, 0.17, 1, and(bells([523, 659, 784, 1047, 784, 1047, 1319], 0.1, 1.5, 0.75), chimes(84, 9, 0.6, 0.16, 0.6)), 0.65),
  run: e(0.5, 0.11, 0.2, (d, r, n) => {
    for (let i = 0; i < 5; i++) {
      thump(d, r, n, i * 0.075, 135 - i * 6, 0.45, 0.09);
      paper(d, r, n, i * 0.075, 0.06, 180, 80, 2400, 0.8 - i * 0.1);
    }
  }, 0.5),
  buy: e(1, 0.12, 0.5, (d, r, n) => {
    // two coins on the counter
    knock(d, r, n, 0, 410, 0.35);
    [2217, 2794].forEach((f, i) => ring(d, r, 0.01 + i * 0.085, [[f, 1, 0.5], [f * 1.51, 0.5, 0.35], [f * 2.63, 0.25, 0.2]], 0.5, 0.001));
  }, 0.5),
  inn: e(3, 0.14, 1, bells([392, 523, 659, 523, 784], 0.2, 1.7, 0.7), 0.6),
};
/** the plain, much repeated ones come in three takes */
const TAKES: Partial<Record<Sfx, number>> = { cursor: 3, step: 3, hit: 3, enemyHit: 3, confirm: 2, run: 1 };

export function renderFx(name: Sfx, take: number): Sound {
  const fx = EFFECTS[name];
  const d = new Float32Array(Math.floor(fx.secs * FX_RATE));
  fx.paint(d, FX_RATE, dice(name.length * 17 + name.charCodeAt(0) + take * 977));
  for (let i = 0; i < 400; i++) d[d.length - 1 - i] *= i / 400;
  level(d, FX_RATE, fx.to, fx.top);
  return { data: d, rate: FX_RATE };
}

// ------------------------------------------------------------- the shelf of finished sounds

interface Kept {
  buf: AudioBuffer;
  loop?: [number, number];
}
const shelf = new Map<string, Kept>();
let shelfSize = 0;
/** samples: about 20 MB, several songs' worth */
const SHELF_MAX = 5_000_000;

function keep(c: BaseAudioContext, key: string, make: () => Sound): Kept {
  let k = shelf.get(key);
  if (k) {
    // back to the young end
    shelf.delete(key);
    shelf.set(key, k);
    return k;
  }
  const s = make();
  const buf = c.createBuffer(1, s.data.length, s.rate);
  buf.copyToChannel(s.data, 0);
  k = { buf, loop: s.loop };
  shelf.set(key, k);
  shelfSize += s.data.length;
  for (const [old, o] of shelf) {
    if (shelfSize <= SHELF_MAX) break;
    if (old === key || old.startsWith('fx ')) continue;
    shelf.delete(old); // notes still sounding hold on to their own buffer
    shelfSize -= o.buf.length;
  }
  return k;
}
const noteOf = (c: BaseAudioContext, inst: Inst, m: number) => keep(c, `${inst} ${m}`, () => renderNote(inst, m));
const drumOf = (c: BaseAudioContext, kit: Kit, k: string, take: number) => keep(c, `drum ${kit}${k}${take}`, () => renderDrum(kit, k, take));
const fxOf = (c: BaseAudioContext, name: Sfx, take: number) => keep(c, `fx ${name}${take}`, () => renderFx(name, take));

// ------------------------------------------------------------- the room and the desk

/** effects stand a little in front of the music */
const SOUND = 1.1;

interface Desk {
  c: BaseAudioContext;
  music: GainNode;
  sound: GainNode;
  /** what goes in here comes back as the room */
  musicRoom: GainNode;
  soundRoom: GainNode;
}

/** A small wooden room: early reflections, then a second and a bit of tail that darkens as it goes. */
function impulse(c: BaseAudioContext): AudioBuffer {
  const rate = c.sampleRate;
  const n = Math.floor(rate * 1.35);
  const b = c.createBuffer(2, n, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = new Float32Array(n);
    const rnd = dice(11 + ch * 5);
    let lp = 0;
    let hp = 0;
    for (let i = Math.floor(rate * 0.012); i < n; i++) {
      const t = i / rate;
      const a = Math.exp((-TAU * (900 + 5200 * Math.exp(-t / 0.22))) / rate);
      lp = lp * a + (rnd() * 2 - 1) * (1 - a);
      hp += (lp - hp) * ((TAU * 170) / rate);
      d[i] = (lp - hp) * Math.pow(10, (-3 * t) / 1.3) * Math.min(1, (t - 0.012) / 0.02) * Math.min(1, (n - i) / 2000);
    }
    for (let i = 0; i < 6; i++) d[Math.floor(rate * (0.009 + rnd() * 0.045))] += (rnd() < 0.5 ? -1 : 1) * 0.12 * (1 - i * 0.12);
    b.copyToChannel(d, ch);
  }
  return b;
}

function makeDesk(c: BaseAudioContext): Desk {
  // straight up to 0.7, then a soft knee that never passes 1: a safety net for a loud blow in a loud bar
  const soft = c.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 1024 - 1) * 2;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.29 * Math.tanh((a - 0.7) / 0.29));
  }
  soft.curve = curve;
  const half = c.createGain();
  half.gain.value = 0.5;
  half.connect(soft).connect(c.destination);
  const room = c.createConvolver();
  room.buffer = impulse(c);
  room.connect(half);
  const bus = (to: AudioNode, on: boolean, vol: number) => {
    const g = c.createGain();
    g.gain.value = on ? vol : 0;
    g.connect(to);
    return g;
  };
  return { c, music: bus(half, musicOn, 1), sound: bus(half, soundOn, SOUND), musicRoom: bus(room, musicOn, 1), soundRoom: bus(room, soundOn, SOUND) };
}

// ------------------------------------------------------------- playing a song

interface Voice {
  src: AudioBufferSourceNode;
  g: GainNode;
  end: number;
}
const MAX_VOICES = 18;
const near = (by: number) => (Math.random() * 2 - 1) * by;

class Performance {
  private out: GainNode;
  private lanes: Record<Chan, GainNode>;
  private nodes: AudioNode[] = [];
  private voices: Voice[] = [];
  private score: Score;
  private stepDur: number;
  private sections: { parts: Record<Chan, Part>; steps: number; loop: boolean }[] = [];
  private sec = 0;
  private step = 0;
  /** renders still to do, the soonest needed first */
  private todo: (() => void)[] = [];
  private lastLead = 0;

  constructor(private desk: Desk, name: string, private start: number, fade: number) {
    const c = desk.c;
    const song = SONGS[name];
    this.score = SCORES[name] ?? DEFAULT;
    this.stepDur = 60 / song.bpm / 4;
    const build = (p: Song['parts'], loop: boolean) => {
      const parts = { lead: parse(p.lead), harm: parse(p.harm), bass: parse(p.bass), drum: parse(p.drum) };
      this.sections.push({ parts, steps: Math.max(...CHANS.map((ch) => parts[ch].steps)), loop });
    };
    if (song.intro) build(song.intro, false);
    build(song.parts, song.loop);

    this.out = c.createGain();
    // a jingle's first note must be heard; anything else eases in under the song that is leaving
    this.out.gain.setValueAtTime(0, 0);
    this.out.gain.setValueAtTime(0, start);
    this.out.gain.linearRampToValueAtTime(this.score.vol, start + (song.intro || !song.loop ? 0.02 : fade));
    this.out.connect(desk.music);
    const wet = c.createGain();
    wet.gain.value = 0.3 * (this.score.room ?? 1);
    this.out.connect(this.nodes[this.nodes.push(wet) - 1]).connect(desk.musicRoom);
    const lane = (vol: number, pan: number) => {
      const g = c.createGain();
      g.gain.value = vol;
      const p = c.createStereoPanner?.();
      if (p) {
        p.pan.value = pan;
        g.connect(p).connect(this.out);
        this.nodes.push(p);
      } else g.connect(this.out);
      this.nodes.push(g);
      return g;
    };
    this.lanes = { lead: lane(1, -0.12), harm: lane(1, 0.3), bass: lane(0.85, 0.05), drum: lane(this.score.drums ?? 1, -0.22) };
    this.plan();
  }

  private players(ch: Chan): Player[] {
    return ch === 'drum' ? [] : (this.score[ch] ?? [{ inst: 'harp', vol: 0.6 }]);
  }

  private plan() {
    const c = this.desk.c;
    const seen = new Set<string>();
    const all: { at: number; key: string; run: () => void }[] = [];
    let base = 0;
    for (const s of this.sections) {
      for (const ch of CHANS)
        for (const [at, n] of s.parts[ch].at) {
          if (ch === 'drum') {
            const kit = this.score.kit ?? 'soft';
            for (let i = 0; i < 3; i++) all.push({ at: base + at + i * 8, key: `${n.note}${i}`, run: () => drumOf(c, kit, n.note, i) });
          } else
            for (const p of this.players(ch)) {
              const m = midi(n.note) + (p.up ?? 0);
              all.push({ at: base + at, key: `${p.inst}${m}`, run: () => noteOf(c, p.inst, m) });
              if (p.roll && n.len > p.roll) all.push({ at: base + at + p.roll, key: `${p.inst}${m + 12}`, run: () => noteOf(c, p.inst, m + 12) });
            }
        }
      base += s.steps;
    }
    all.sort((a, b) => a.at - b.at);
    for (const a of all) if (!seen.has(a.key) && seen.add(a.key)) this.todo.push(a.run);
  }

  /** Render ahead of need, a few milliseconds at a time. */
  prepare(ms: number) {
    const from = performance.now();
    while (this.todo.length && performance.now() - from < ms) this.todo.shift()!();
  }

  private voice(k: Kept, lane: GainNode, t: number, rate = 1): Voice {
    const c = this.desk.c;
    const src = c.createBufferSource();
    src.buffer = k.buf;
    src.playbackRate.value = rate;
    if (k.loop) {
      src.loop = true;
      [src.loopStart, src.loopEnd] = k.loop;
    }
    const g = c.createGain();
    src.connect(g).connect(lane);
    const v: Voice = { src, g, end: t + k.buf.duration };
    this.voices = this.voices.filter((o) => o.end > t);
    if (this.voices.length >= MAX_VOICES) {
      // the one nearest its end makes way
      const o = this.voices.reduce((a, b) => (a.end < b.end ? a : b));
      this.voices.splice(this.voices.indexOf(o), 1);
      o.src.stop(Math.max(t, c.currentTime));
    }
    this.voices.push(v);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
    };
    src.start(t);
    return v;
  }

  private play(p: Player, lane: GainNode, m: number, t: number, dur: number, vel: number) {
    const k = noteOf(this.desk.c, p.inst, m);
    const how: Maker = MAKERS[p.inst];
    const v = this.voice(k, lane, t, 1 + near(0.0012));
    const g = v.g.gain;
    const vol = vel * (p.vol ?? 1);
    if (how.kind === 'held') {
      const a = Math.min(how.attack, dur * 0.35);
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(vol, t + a);
      g.setTargetAtTime(vol * how.sus, t + a, how.sink);
      const off = t + Math.max(a, dur * 0.96);
      g.setTargetAtTime(0, off, how.release / 3);
      v.end = off + how.release * 2;
      v.src.stop(v.end);
    } else {
      g.setValueAtTime(vol, t);
      // strings and combs ring on a little after their time
      const off = t + dur + (p.inst === 'upright' ? 0 : 0.12);
      if (off < v.end) {
        g.setTargetAtTime(0, off, how.release / 3);
        v.end = Math.min(v.end, off + how.release * 2);
        v.src.stop(v.end);
      }
    }
  }

  /** Put every note up to `until` on the clock. */
  pump(until: number) {
    const c = this.desk.c;
    while (this.sec < this.sections.length) {
      const s = this.sections[this.sec];
      let t = this.start + this.step * this.stepDur;
      if (t > until) return;
      if (t < c.currentTime) {
        // the page was stuck for a moment: carry on from here instead of cramming the missed notes in
        this.start += c.currentTime + 0.03 - t;
        t = c.currentTime + 0.03;
      }
      if (musicOn) this.bar(s.parts, t);
      if (++this.step >= s.steps) {
        this.start += this.step * this.stepDur;
        this.step = 0;
        if (!s.loop) this.sec++;
      }
    }
  }

  private bar(parts: Record<Chan, Part>, t: number) {
    const now = this.desk.c.currentTime;
    for (const ch of CHANS) {
      const part = parts[ch];
      if (!part.steps) continue;
      const at = this.step % part.steps;
      const n = part.at.get(at);
      if (!n) continue;
      const beat = this.step % 16 === 0 ? 1 : this.step % 8 === 0 ? 0.95 : this.step % 4 === 0 ? 0.9 : 0.82;
      const vel = beat * (1 + near(0.06));
      if (ch === 'drum') {
        const v = this.voice(drumOf(this.desk.c, this.score.kit ?? 'soft', n.note, Math.floor(Math.random() * 3)), this.lanes.drum, Math.max(now, t + near(0.004)));
        v.g.gain.value = vel * (n.note === 'h' && at % 4 ? 0.75 : 1);
        continue;
      }
      const dur = n.len * this.stepDur;
      const m = midi(n.note);
      const when = Math.max(now, t + near(ch === 'bass' ? 0.004 : 0.008));
      // a leap in the tune takes a touch more breath
      const lift = ch === 'lead' ? 1 + Math.min(0.08, Math.abs(m - (this.lastLead || m)) * 0.01) : 1;
      if (ch === 'lead') this.lastLead = m;
      this.players(ch).forEach((p, i) => {
        const roll = p.roll ?? 0;
        const first = m + (p.up ?? 0);
        for (let s = 0; s < n.len; s += roll || n.len) {
          const again = s / (roll || 1);
          const left = dur - s * this.stepDur;
          this.play(p, this.lanes[ch], first + (again % 2 ? 12 : 0), when + s * this.stepDur + i * 0.006, left, vel * lift * (again ? (again % 2 ? 0.5 : 0.7) : 1));
        }
      });
    }
  }

  stop(fade: number) {
    const t = this.desk.c.currentTime;
    const g = this.out.gain;
    const v = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(v, t);
    g.linearRampToValueAtTime(0, t + fade);
    for (const o of this.voices) o.src.stop(t + fade + 0.02);
    // by the audio clock's leave: long enough for the room to fall quiet as well
    setTimeout(() => [this.out, ...this.nodes].forEach((x) => x.disconnect()), fade * 1000 + 300);
  }
}

// ------------------------------------------------------------- the live game's interface

let ctx: AudioContext | null = null;
let desk: Desk;
let musicOn = true;
let soundOn = true;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  desk = makeDesk(ctx);
  // the effects are made one by one in quiet moments; one that is needed sooner is made on the spot
  const names = Object.keys(EFFECTS) as Sfx[];
  const next = () => {
    const n = names.shift();
    if (!n || !ctx) return;
    for (let i = 0; i < (TAKES[n] ?? 1); i++) fxOf(ctx, n, i);
    setTimeout(next, 120);
  };
  setTimeout(next, 400);
  return ctx;
}

/** Call from a user gesture (browsers start audio suspended). */
export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended' && !document.hidden) void c.resume();
}

/** Silence while the app is minimised or the screen is locked; the song carries on from the same note afterwards. */
export function pauseAudioWhenHidden() {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    // no check of ctx.state: a suspend from a moment ago may not have finished yet
    if (document.hidden) void ctx.suspend().catch(() => {});
    else void ctx.resume().catch(() => {});
  });
  // if the browser wants a touch before it resumes, any touch on any screen will do
  document.addEventListener('pointerup', () => ctx && unlockAudio(), true);
}

const FADE = 0.4;
let current: string | null = null;
let timer: number | undefined;
let playing: Performance | null = null;

export function playMusic(name: string | null) {
  if (name === current) return;
  current = name;
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
  const c = ensure();
  playing?.stop(FADE);
  playing = null;
  if (!c || !name || !SONGS[name]) return;
  const p = new Performance(desk, name, c.currentTime + 0.18, FADE);
  playing = p;
  const tick = () => {
    if (playing !== p) return;
    p.pump(c.currentTime + 0.35);
    if (musicOn) p.prepare(4);
  };
  tick();
  timer = window.setInterval(tick, 60);
}

export const currentMusic = () => current;

function turn(on: boolean, vol: number, ...to: GainNode[]) {
  for (const g of to) g.gain.setTargetAtTime(on ? vol : 0, ctx!.currentTime, 0.03);
}
export function setMusicOn(on: boolean) {
  musicOn = on;
  if (ctx) turn(on, 1, desk.music, desk.musicRoom);
}
export function setSoundOn(on: boolean) {
  soundOn = on;
  if (ctx) turn(on, SOUND, desk.sound, desk.soundRoom);
}

const lastTake: Partial<Record<Sfx, number>> = {};
let sounding = 0;
function playFx(to: Desk, name: Sfx, t: number) {
  const fx = EFFECTS[name];
  // a name this file does not know must not stop the game; a dozen at once is a din
  if (!fx || sounding >= 12) return;
  const take = ((lastTake[name] ?? -1) + 1) % (TAKES[name] ?? 1);
  lastTake[name] = take;
  const src = to.c.createBufferSource();
  src.buffer = fxOf(to.c, name, take).buf;
  // bells keep their pitch; paper and wood never fall quite the same way twice
  src.playbackRate.value = TAKES[name] ? 1 + near(0.05) : 1;
  const wet = to.c.createGain();
  wet.gain.value = fx.room * 0.4;
  src.connect(to.sound);
  src.connect(wet).connect(to.soundRoom);
  sounding++;
  src.onended = () => {
    sounding--;
    src.disconnect();
    wet.disconnect();
  };
  src.start(t);
}

export function sfx(name: Sfx) {
  const c = ensure();
  // hidden: the audio clock stands still, so effects would pile up and all sound at once on return
  if (!c || !soundOn || document.hidden) return;
  playFx(desk, name, c.currentTime + 0.005);
}

/** For measuring (not in the bundle): the start of a song, or an effect, through the whole desk. */
export async function renderOffline(what: { song?: string; fx?: Sfx }, secs: number, rate = 48000): Promise<AudioBuffer> {
  const c = new OfflineAudioContext(2, Math.floor(secs * rate), rate);
  const to = makeDesk(c);
  if (what.song) {
    // as it goes live: a little ahead of the clock, bit by bit
    const p = new Performance(to, what.song, 0.05, FADE);
    p.pump(0.35);
    for (let t = 0.25; t < secs; t += 0.25)
      void c.suspend(t).then(() => {
        p.pump(t + 0.35);
        void c.resume();
      });
  }
  if (what.fx) playFx(to, what.fx, 0.02);
  sounding = 0;
  return c.startRendering();
}
