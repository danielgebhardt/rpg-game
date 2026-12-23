/**
 * Figures made of moving parts (see DESIGN.md "Rig part"). A pose says how far each part turns or shifts from rest;
 * people's poses are made here from a few sine waves, monsters bring their own idle motion in their atlas.
 */
import { ENEMIES } from '@game/data/enemies';
import { LOOKS, type Look } from '@game/art/chars';
import type { DrawOpts, Mat, Painter, Pose, RigView } from './api';
import { assets } from './assets';

export const mul = (p: Mat, q: Mat): Mat => [
  p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5],
];
/** units -> screen: origin at (x,y), `unit` CSS px per unit, optional mirror and turn */
export const place = (x: number, y: number, unit: number, o: { flip?: boolean; rot?: number; sx?: number; sy?: number } = {}): Mat => {
  const c = Math.cos(o.rot ?? 0);
  const s = Math.sin(o.rot ?? 0);
  const sx = unit * (o.sx ?? 1) * (o.flip ? -1 : 1);
  const sy = unit * (o.sy ?? 1);
  return [c * sx, s * sx, -s * sy, c * sy, x, y];
};

export interface RigDraw extends DrawOpts {
  /** used when the rig is missing: the colours of this look */
  look?: string | Look;
  /** leave these parts out (a weapon while talking) */
  hide?: string[];
}

export function rigView(name: string, view: string): RigView | null {
  const r = assets.rig(name);
  if (!r) return null;
  return r.views[view] ?? r.views[Object.keys(r.views)[0]] ?? null;
}

/** Draws a figure. `name`: 'people:kael', 'heroes:kael', 'mon-slime:slime' or a bare rig name. `m`: units -> screen (see `place`). */
export function drawRig(p: Painter, name: string, view: string, m: Mat, pose: Pose = {}, o: RigDraw = {}) {
  const v = rigView(name, view);
  if (!v) return standIn(p, name, view, m, pose, o);
  const mats = new Map<string, Mat>();
  const parts = v.parts;
  const root = pose.root;
  let base = m;
  if (root) base = mul(m, local(0, 0, root));
  const matOf = (n: string | null, depth = 0): Mat => {
    if (!n || depth > 8) return base;
    const had = mats.get(n);
    if (had) return had;
    const q = parts.find((x) => x.name === n);
    if (!q) return base;
    let mm = matOf(q.parent, depth + 1);
    const ps = pose[n];
    if (ps) mm = mul(mm, local(q.px, q.py, ps));
    mats.set(n, mm);
    return mm;
  };
  const atlas = assets.rig(name)!.atlas;
  for (const q of parts) {
    if (o.hide?.includes(q.name)) continue;
    const mm = matOf(q.name);
    const spr = q.sprite.includes(':') ? q.sprite : `${atlas}:${q.sprite}`;
    const b = (pose[q.name]?.bend ?? 0) * (q.bend ?? 1);
    if (q.bend && Math.abs(b) > 0.004) p.spriteBent(spr, mm, [q.px, q.py], b, o);
    else p.spriteM(spr, mm, o);
  }
}

function local(px: number, py: number, q: NonNullable<Pose[string]>): Mat {
  const c = Math.cos(q.rot ?? 0);
  const s = Math.sin(q.rot ?? 0);
  const sx = q.sx ?? 1;
  const sy = q.sy ?? 1;
  const a = c * sx;
  const b = s * sx;
  const cc = -s * sy;
  const d = c * sy;
  return [a, b, cc, d, px + (q.x ?? 0) - a * px - cc * py, py + (q.y ?? 0) - b * px - d * py];
}

/** a soft plain figure in the look's colours, for people and monsters whose art isn't there yet */
function standIn(p: Painter, name: string, view: string, m: Mat, pose: Pose, o: RigDraw) {
  (window as unknown as { __missing: Set<string> }).__missing.add('rig ' + name);
  const id = name.replace(/^.*:/, '');
  const base = pose.root ? mul(m, local(0, 0, pose.root)) : m;
  const S = (shape: string, w: number, h: number, x: number, y: number, tint: number, part?: string) => {
    const f = assets.fallback.frame(shape);
    let mm = base;
    const q = part ? pose[part] : undefined;
    if (q) mm = mul(mm, local(x, y - h / 2, { ...q, sx: 1, sy: 1 }));
    p.spriteM(shape, mul(mm, [w * (f.s / f.w), 0, 0, h * (f.s / f.h), x, y - h / 2]), { ...o, tint: mulTint(tint, o.tint) });
  };
  if (view === 'battle' || name.startsWith('mon')) {
    const e = ENEMIES[id];
    const c = e?.tint ?? 0x8890a0;
    const k = e?.boss ? 2.4 : 1.2;
    S('#body', 0.95 * k, 0.8 * k, 0, 0, c);
    for (const x of [0.12, 0.3]) S('#ball', 0.1 * k, 0.12 * k, x * k, -0.5 * k, 0xfff8e0);
    return;
  }
  const look = typeof o.look === 'object' ? o.look : (LOOKS[o.look ?? id] ?? LOOKS.man);
  S('#ball', 0.2, 0.32, -0.1, -0.12, look.pants, view === 'side' ? 'legB' : 'legL');
  S('#ball', 0.2, 0.32, 0.1, -0.12, look.pants, view === 'side' ? 'legF' : 'legR');
  S('#body', 0.56, 0.78, 0, -0.18, look.clothes, 'torso');
  S('#ball', 0.5, 0.54, 0, -1.05, look.skin ?? 0xf3c99c, 'head');
  S('#ball', 0.56, view === 'back' ? 0.6 : 0.3, view === 'side' ? -0.05 : 0, view === 'back' ? -1.08 : -1.24, look.hat && look.hat !== 'none' ? (look.hatColor ?? look.hair) : look.hair, 'head');
}
const mulTint = (a: number, b?: number) => {
  if (b === undefined) return a;
  let r = 0;
  for (const s of [16, 8, 0]) r |= Math.round((((a >> s) & 255) * ((b >> s) & 255)) / 255) << s;
  return r;
};

export type Action = 'idle' | 'walk' | 'attack' | 'cast' | 'hurt' | 'ko' | 'victory' | 'defend' | 'item';
const { sin, PI, min, max } = Math;
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * A person's pose. `t`: seconds for the ones that go round (idle, walk, victory), progress 0..1 for the rest
 * (attack: wind up, strike at about 0.45, settle; ko: 0 standing .. 1 down). `seed` keeps people out of step.
 */
export function personPose(a: Action, t: number, view: string, seed = 0): Pose {
  const side = view === 'side' || view === 'battle';
  const br = sin((a === 'walk' ? 0 : t) * 1.9 + seed);
  const idle: Pose = {
    torso: { sy: 1 + br * 0.011, y: 0 },
    head: { y: -br * 0.012, rot: sin(t * 0.7 + seed * 1.7) * 0.025 },
    armF: { rot: br * 0.035 }, armB: { rot: -br * 0.035 }, armL: { rot: br * 0.03 }, armR: { rot: -br * 0.03 },
    cape: { bend: 0.06 * sin(t * 1.3 + seed) + (side ? 0.07 : 0) }, hair: { bend: 0.05 * sin(t * 1.5 + seed) }, robe: { bend: 0.03 * sin(t * 1.4 + seed) },
  };
  if (a === 'idle') return idle;
  if (a === 'walk') {
    const w = t * PI * 2;
    const s = sin(w);
    const c = sin(w + PI / 2);
    const hop = -Math.abs(c) * 0.05;
    if (side)
      return {
        root: { y: hop, rot: 0.045 },
        legF: { rot: -s * 0.62, y: max(0, 0) - max(0, c) * 0.05 }, legB: { rot: s * 0.62, y: -max(0, -c) * 0.05 },
        armF: { rot: s * 0.6 }, armB: { rot: -s * 0.6 },
        torso: { rot: 0.02 * c }, head: { rot: -0.03 + 0.03 * sin(w * 2) },
        cape: { bend: 0.42 + 0.14 * sin(w * 2) }, hair: { bend: 0.22 + 0.12 * sin(w * 2 + 1) }, robe: { bend: 0.12 * s, sx: 1 + 0.05 * Math.abs(s) },
      };
    return {
      root: { y: hop, rot: 0.028 * s },
      legL: { y: -max(0, s) * 0.13, sy: 1 - max(0, s) * 0.08 }, legR: { y: -max(0, -s) * 0.13, sy: 1 - max(0, -s) * 0.08 },
      armL: { rot: 0.1 + 0.14 * s, y: 0.02 * s, sy: 1 - 0.08 * s }, armR: { rot: -0.1 + 0.14 * s, y: -0.02 * s, sy: 1 + 0.08 * s },
      head: { rot: -0.02 * s }, cape: { bend: 0.1 * s, sx: 1.03 }, hair: { bend: 0.09 * s }, robe: { bend: 0.05 * s },
    };
  }
  if (a === 'attack') {
    // the blade goes up over the shoulder, sweeps down in front and stops there, then the arm comes back
    const back = ease(min(1, t / 0.3));
    const hit = ease(max(0, min(1, (t - 0.3) / 0.14)));
    const rest = ease(max(0, min(1, (t - 0.66) / 0.34)));
    const swing = (up: number, end: number) => lerp(lerp(up * back, end, hit), 0, rest);
    const arm = swing(-2.45, -0.8);
    const lean = swing(-0.16, 0.24);
    return {
      root: { x: swing(-0.08, 0.26), y: swing(-0.03, 0.02) },
      torso: { rot: lean }, head: { rot: -lean * 0.5 },
      armF: { rot: arm }, armB: { rot: swing(0.5, -1.0) }, armR: { rot: arm }, armL: { rot: -arm * 0.3 },
      legF: { rot: swing(0, -0.42) }, legB: { rot: swing(0, 0.36) },
      // turned at the wrist, so the edge leads
      weapon: { rot: swing(0.45, 1.75) }, weaponB: { rot: swing(0.2, 0.9) },
      cape: { bend: lerp(0.2 * back + 0.55 * hit, 0.07, rest) }, hair: { bend: lerp(0.3 * hit, 0, rest) },
    };
  }
  if (a === 'cast' || a === 'item') {
    const up = ease(min(1, t / 0.35)) * (1 - ease(max(0, min(1, (t - 0.8) / 0.2))));
    const wob = sin(t * 40) * 0.02 * up;
    return {
      root: { y: -0.05 * up }, torso: { rot: -0.08 * up }, head: { rot: -0.12 * up },
      armF: { rot: -2.0 * up + wob }, armB: { rot: -1.5 * up - wob }, armL: { rot: 1.9 * up }, armR: { rot: -1.9 * up }, weapon: { rot: 2.15 * up },
      cape: { bend: 0.07 + 0.4 * up + wob * 3 }, hair: { bend: 0.26 * up + wob * 2 }, robe: { sx: 1 + 0.06 * up },
    };
  }
  if (a === 'hurt') {
    const k = sin(min(1, t) * PI);
    return { root: { x: -0.16 * k, rot: -0.12 * k }, torso: { rot: -0.16 * k }, head: { rot: 0.28 * k }, armF: { rot: -0.6 * k }, armB: { rot: -0.8 * k }, legF: { rot: -0.18 * k }, cape: { bend: -0.25 * k } };
  }
  if (a === 'ko') {
    const k = ease(min(1, t));
    return { root: { rot: -1.45 * k, y: -0.16 * k, x: 0.72 * k }, head: { rot: -0.2 * k }, armF: { rot: -0.7 * k }, armB: { rot: 0.5 * k }, legF: { rot: 0.16 * k }, legB: { rot: -0.1 * k }, cape: { bend: 0.05 } };
  }
  if (a === 'defend') {
    const k = ease(min(1, t));
    return { ...idle, root: { y: 0.05 * k, sy: 1 - 0.03 * k }, torso: { rot: -0.08 * k }, armF: { rot: -1.0 * k }, armB: { rot: -0.7 * k }, legF: { rot: -0.2 * k }, legB: { rot: 0.24 * k } };
  }
  // victory: a bounce with the arm thrown up
  const j = Math.abs(sin(t * 5 + seed));
  return { root: { y: -0.12 * j }, armF: { rot: -2.6 + 0.2 * j }, weapon: { rot: 1.7 }, armB: { rot: -0.4 }, armR: { rot: -2.5 }, armL: { rot: 0.3 }, legF: { rot: -0.18 * j }, legB: { rot: 0.2 * j }, head: { rot: -0.1 }, cape: { bend: 0.1 + 0.2 * (1 - j) }, hair: { bend: 0.1 * j } };
}

/** A monster's idle motion from its atlas (or a plain breath), and simple actions on top of it. */
export function monsterPose(v: RigView | null, time: number, seed = 0, a: Action = 'idle', t = 0): Pose {
  const pose: Pose = {};
  const at = (n: string) => (pose[n] ??= {});
  if (v?.idle?.length)
    for (const i of v.idle) {
      const val = i.amp * sin((time * i.hz + i.ph) * PI * 2 + seed);
      const q = at(i.part);
      if (i.kind === 'sx' || i.kind === 'sy') q[i.kind] = (q[i.kind] ?? 1) + val;
      else q[i.kind] = (q[i.kind] ?? 0) + val;
    }
  const b = v?.idle?.length ? 0.3 : 1;
  const r = at('root');
  r.sy = (r.sy ?? 1) + sin(time * 2.1 + seed) * 0.022 * b;
  r.sx = (r.sx ?? 1) - sin(time * 2.1 + seed) * 0.014 * b;
  if (a === 'attack') {
    const back = ease(min(1, t / 0.3));
    const hit = ease(max(0, min(1, (t - 0.3) / 0.16)));
    const rest = ease(max(0, min(1, (t - 0.6) / 0.4)));
    r.x = (r.x ?? 0) + lerp(lerp(-0.14 * back, 0.5, hit), 0, rest);
    r.rot = (r.rot ?? 0) + lerp(lerp(-0.1 * back, 0.13, hit), 0, rest);
    r.sx += lerp(lerp(-0.05 * back, 0.09, hit), 0, rest);
    r.sy += lerp(lerp(0.06 * back, -0.05, hit), 0, rest);
    for (const n of ['jaw', 'mouth']) if (v?.parts.some((x) => x.name === n)) at(n).rot = (pose[n].rot ?? 0) + 0.5 * hit * (1 - rest);
    for (const n of ['armF', 'armR', 'clawF', 'clawR']) if (v?.parts.some((x) => x.name === n)) at(n).rot = (pose[n].rot ?? 0) + lerp(lerp(-0.9 * back, 0.8, hit), 0, rest);
  } else if (a === 'cast') {
    const k = sin(min(1, t) * PI);
    r.y = (r.y ?? 0) - 0.1 * k;
    r.sy += 0.07 * k;
    r.sx += 0.03 * k;
  } else if (a === 'hurt') {
    const k = sin(min(1, t) * PI);
    r.x = (r.x ?? 0) - 0.14 * k;
    r.rot = (r.rot ?? 0) - 0.09 * k;
    r.sx -= 0.05 * k;
  }
  return pose;
}

export interface MonRig { name: string; tint?: number; size: number; flip: boolean }
const tried = new Map<string, Promise<MonRig>>();

/** The rig for an enemy: its own atlas, or its kind's (tinted toward its colour), loading what it needs. */
export function loadMonster(id: string): Promise<MonRig> {
  const e = ENEMIES[id];
  const go = async (): Promise<MonRig> => {
    if (await assets.atlas(`mon-${id}`)) return found(`mon-${id}`, id, undefined);
    if (e && (await assets.atlas(`mon-${e.art}`))) return found(`mon-${e.art}`, e.art, e.tint);
    return { name: `mon:${id}`, size: e?.boss ? 2.2 : 1.1, flip: false };
  };
  let p = tried.get(id);
  if (!p || !assets.rig((p as unknown as { rig?: string }).rig ?? '')) {
    p = go();
    void p.then((r) => ((p as unknown as { rig?: string }).rig = r.name));
    tried.set(id, p);
  }
  return p;
}
function found(atlas: string, id: string, tint?: number): MonRig {
  const r = assets.rig(`${atlas}:${id}`) ?? assets.rig(`${atlas}:${atlas.slice(4)}`);
  const name = r ? `${atlas}:${r.name}` : `mon:${id}`;
  const v = r && (r.views.battle ?? Object.values(r.views)[0]);
  return { name, tint: tint === undefined ? undefined : soften(tint), size: v?.size ?? r?.size ?? 1.3, flip: false };
}
/** a tint that colours without blacking the art out: pulled toward white, brightest channel full */
function soften(c: number) {
  const ch = [16, 8, 0].map((s) => (c >> s) & 255);
  const top = max(...ch, 1);
  return ch.reduce((a, v) => (a << 8) | Math.round(255 * (0.42 + 0.58 * (v / top)) * (0.7 + 0.3 * (top / 255))), 0);
}
