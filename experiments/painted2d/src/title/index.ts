/** The title screen: a painted sky from night to dawn round the broken crystal, and the way into the game. */
import './title.css';
import { CHAPTERS } from '../chapters';
import { MAPS } from '@game/data/maps';
import { playMusic, sfx, unlockAudio } from '@game/game/audio';
import { applySettings } from '@game/game/session';
import { hasSave, latestSave, saveInfo, type SaveInfo, type Slot } from '@game/game/state';
import { GAME_NAME } from '@game/name';
import type { Assets, Env, Painter, Scene } from '../engine/api';
import { loadBackdrop, type Backdrop } from '../battle/backdrop';
import { beam, Fx, mix, rnd } from '../battle/fx';
import { ui } from '../ui';
import { gemKey, gemSize, loadGems, SPLINTERS } from './gems';
import { el, list, push, root } from '../ui/dom';
import { face, facesReady } from '../ui/faces';
import { fmtTime } from '../ui/menus';

const PROLOGUE = ['For three hundred years the Dawnshard, a crystal of living light, kept the Long Night out of the land of Aldmere.', '', 'Then, one quiet autumn night, the sky split open...'];

/** `ending`: arrives here from the end of the story, with a thank-you first. */
/** a new game, a saved one, or the start of a chapter (1 to 9) with a ready-made party */
export type TitleChoice = 'new' | Slot | number;

export function createTitle(assets: Assets, start: (mode: TitleChoice) => void, ending = false): Scene & { ready: Promise<void> } {
  return new TitleScene(assets, start, ending);
}

class TitleScene implements Scene {
  readonly ready: Promise<void>;
  private bd: Backdrop | null = null;
  private fx = new Fx();
  private box = el('div', 'tt', root());
  private t = 0;
  private due = 0;
  private fade = 1;
  private fadeTo = 0;
  private burst = 0;
  private gone = false;
  private stars = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random() ** 1.4 * 0.5, s: rnd(3, 9), p: rnd(0, 6), v: rnd(0.6, 2) }));
  /** broken pieces circling the crystal */
  private bits = Array.from({ length: 13 }, (_, i) => ({ g: 1 + (i % SPLINTERS), a: (i / 13) * 6.28 + rnd(-0.2, 0.2), r: rnd(0.2, 0.46), s: rnd(0.07, 0.2), v: rnd(0.05, 0.13), p: rnd(0, 6), y: rnd(-0.12, 0.12) }));

  constructor(assets: Assets, private start: (mode: TitleChoice) => void, private ending: boolean) {
    ui.hud(false);
    applySettings();
    el('h1', '', this.box, GAME_NAME);
    el('div', 'sub', this.box, 'A tale of Aldmere');
    const f = el('div', 'foot2', this.box, 'Painted 2D experiment');
    const a = el('a', '', null, 'The original game');
    a.href = '../../';
    f.append(' \u00b7 ', a);
    this.ready = assets.json<{ layers?: unknown[] }>('./art/title.json').then(async (j) => {
      if (j?.layers?.length) this.bd = await loadBackdrop(assets, 'title', null);
      await Promise.all([facesReady, loadGems(assets)]);
    });
    void this.ready.then(() => this.flow());
    ((window as unknown as { __p2d?: Record<string, unknown> }).__p2d ??= {}).title = this;
  }

  private async flow() {
    if (this.ending) {
      playMusic('title');
      await new Promise((r) => setTimeout(r, 900));
      await ui.say('The Dawnshard shines again over Aldmere. Thank you for playing!');
    } else {
      const tap = el('div', 'tap', this.box, 'Tap to begin');
      await ui.waitTap();
      tap.remove();
    }
    if (this.gone) return;
    unlockAudio();
    playMusic('title');
    await this.menu();
  }

  private async menu() {
    for (;;) {
      const save = hasSave();
      const acts = el('div', 'acts', this.box);
      const holder = el('div', '', acts);
      const info = latestSave();
      if (info) this.card(acts, info);
      const r = await list([{ label: 'New Game' }, { label: 'Continue', disabled: !save }, { label: 'Chapters' }], { parent: holder, start: save ? 1 : 0, cancel: false });
      acts.remove();
      if (r === 0) {
        if (save && !(await ui.ask('Start a new game? Your saved game stays until you save over it. The autosave will be replaced.'))) continue;
        await this.prologue();
        return this.leave('new');
      }
      if (r === 2) {
        const n = await ui.choose(CHAPTERS.map((c, i) => ({ label: `${i + 1}. ${c.name}`, right: `Lv ${c.level ?? 1}` })), { title: 'Start at chapter' });
        if (n < 0 || !(await ui.ask(`Start here with a ready-made party?${n === 8 ? ' This one opens on its story: finish it in the main game first.' : ''}${save ? ' Your saved game stays until you save over it. The autosave will be replaced.' : ''}`))) continue;
        return this.leave(n + 1);
      }
      const slot = await this.pickSlot();
      if (!slot) continue;
      return this.leave(slot);
    }
  }

  private card(parent: Element, info: SaveInfo) {
    const c = el('div', 'pn card', parent);
    for (const h of info.party) {
      const p = el('div', 'p', c);
      face(p, h.id, 50, 56);
      el('span', '', p, `Lv ${h.level}`);
    }
    const w = el('div', 'w', c, MAPS[info.map]?.name ?? '');
    el('span', '', w, fmtTime(info.playtime));
  }

  /** Continue from the manual save, or offer the autosave when it is newer (or the only one). */
  private async pickSlot(): Promise<Slot | null> {
    const man = saveInfo('manual');
    const auto = saveInfo('auto');
    if (!auto || (man && man.savedAt >= auto.savedAt)) return man ? 'manual' : null;
    if (!man) return 'auto';
    const row = (label: string, i: SaveInfo) => ({ label, right: `${MAPS[i.map]?.name ?? ''} ${fmtTime(i.playtime)}` });
    const r = await ui.choose([row('Saved', man), row('Autosave', auto)], { title: 'Continue from', start: 1 });
    return r === 0 ? 'manual' : r === 1 ? 'auto' : null;
  }

  private async prologue() {
    this.box.style.transition = 'opacity .6s';
    this.box.style.opacity = '0';
    this.fadeTo = 0.8;
    const p = el('div', 'prologue', root());
    PROLOGUE.forEach((l, i) => (el('p', '', p, l).style.animationDelay = `${0.5 + i * 0.9}s`));
    await new Promise<void>((resolve) => {
      const c = el('div', 'catch', root());
      const from = performance.now();
      const end = () => {
        clearTimeout(timer);
        close();
        c.remove();
        resolve();
      };
      const skip = () => performance.now() - from > 500 && end();
      c.onclick = skip;
      const close = push({ key: skip });
      const timer = setTimeout(end, 8500);
    });
    p.remove();
    sfx('bolt');
    this.fade = this.fadeTo = 0;
    this.burst = 1;
    await new Promise((r) => setTimeout(r, 750));
  }

  private async leave(mode: TitleChoice) {
    this.fadeTo = 1;
    await new Promise((r) => setTimeout(r, 420));
    this.destroy();
    this.start(mode);
  }

  frame(p: Painter, dt: number) {
    if (this.gone) return;
    dt = Math.min(dt, 0.05);
    const T = (this.t += dt);
    const { W, H } = p;
    this.fade += Math.max(-dt * 1.6, Math.min(dt * 2.6, this.fadeTo - this.fade));
    this.burst = Math.max(0, this.burst - dt * 0.9);
    this.fx.k = Math.min(1.5, Math.max(0.8, W / 390));
    this.fx.cam = (x, y) => [x, y];
    // on an upright phone the tree leans out of the way and the crystal hangs clear of it
    const tall = W < H;
    const cx = W * (tall ? 0.565 : 0.5);
    const cy = H * 0.42 + Math.sin(T * 0.8) * 6;
    const u = Math.min(W, H * 0.6);
    const beat = 0.85 + 0.15 * Math.sin(T * 1.5);
    const env: Env = {
      ambient: 0xd8ccf0, ambientK: 0.85, sun: 0xffd8a0, sunK: 0.4, sunDir: [0, 0.4, 0.8], lights: [{ x: cx, y: cy, r: u * 1.1, color: 0xffd090, k: 0.6 * beat, z: 120 }],
      bloom: 0.7 + this.burst, vignette: 0.42, shadowTint: 0x2a1458, lightTint: 0xffe2b0, gradeK: 0.2, saturation: 1.05, fade: this.fade, fadeColor: 0x05030f, clear: 0x0a0720,
    };
    p.begin(env);
    const sway = Math.sin(T * 0.13);
    const layers = this.bd?.layers;
    const bd = this.bd;
    const draw = (l: NonNullable<typeof layers>[number]) => {
      const k = Math.max((W * 1.16) / bd!.w, H / bd!.h);
      const w = bd!.w * k;
      const room = Math.max(0, (w - W) / 2 - W * 0.05);
      p.image(l.key, W / 2 - w / 2 - (tall && l.depth >= 0.7 ? Math.min(room, W * 0.07) : 0) + sway * l.depth * W * 0.045, (H - bd!.h * k) / 2 + l.y * k, w, l.h * k, { lit: 0.15, add: l.add });
    };
    if (layers) layers.filter((l) => l.depth < 0.5).forEach(draw);
    else this.sky(p, W, H, T);
    for (const s of this.stars) p.dot('star', s.x * W, s.y * H, s.s, 0xf0e8ff, (0.35 + 0.65 * Math.sin(T * s.v + s.p) ** 2) * 0.8, { add: true });
    this.crystal(p, cx, cy, u, T, beat);
    if (layers) layers.filter((l) => l.depth >= 0.5).forEach(draw);
    else this.land(p, W, H, T);
    this.due -= dt;
    if (this.due < 0) {
      this.due = 0.12;
      this.fx.put('spark', cx + rnd(-0.16, 0.16) * u, cy + rnd(-0.1, 0.2) * u, { vx: rnd(-10, 10), vy: -rnd(14, 44), size: rnd(4, 10), color: 0xffe2a0, life: rnd(1.5, 3) });
      if (Math.random() < 0.3) this.fx.put('spark', rnd(0, W), H * rnd(0.6, 1), { vx: rnd(-6, 6), vy: -rnd(5, 18), size: rnd(5, 11), color: 0xffc070, life: rnd(3, 5), a: 0.7 });
    }
    this.fx.update(dt);
    this.fx.draw(p, (x, y) => [x, y]);
    if (this.burst > 0) p.rect(0, 0, W, H, 0xfff2d0, this.burst ** 2);
    p.end();
  }

  private crystal(p: Painter, x: number, y: number, u: number, T: number, beat: number) {
    p.glow(x, y, u * 0.8, 0xffa850, 0.34 * beat);
    p.glow(x, y, u * 0.42, 0xffd890, 0.4 * beat);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28 + T * 0.045;
      const l = u * (0.42 + 0.14 * Math.sin(T * 0.7 + i * 2.2));
      beam(p, x + Math.cos(a) * l * 0.12, y + Math.sin(a) * l * 0.12, x + Math.cos(a) * l * 1.5, y + Math.sin(a) * l * 1.5, u * 0.05, 0xffd890, 0.16 * beat);
    }
    const bits = this.bits.map((b) => ({ b, d: Math.sin(b.a + T * b.v) })).sort((m, n) => m.d - n.d);
    const bit = ({ b, d }: (typeof bits)[number]) => {
      const a = b.a + T * b.v;
      const bx = x + Math.cos(a) * b.r * u * 1.05;
      const by = y + d * b.r * u * 0.4 + b.y * u + Math.sin(T * 0.9 + b.p) * 5;
      const s = b.s * u * (0.85 + 0.3 * d);
      p.glow(bx, by, s * 0.9, 0xffb050, 0.22);
      this.gem(p, b.g, bx, by, s, Math.sin(T * 0.35 + b.p) * 0.7 + b.p, d);
    };
    bits.filter((m) => m.d < 0).forEach(bit);
    this.gem(p, 0, x, y, u * 0.62, Math.sin(T * 0.5) * 0.02, 1);
    // light along the break
    p.glow(x + u * 0.05, y, u * 0.12, 0xfff0c0, 0.5 * beat);
    p.dot('star', x - u * 0.035, y - u * 0.19, u * (0.2 + 0.05 * Math.sin(T * 2.1)), 0xfff6dc, 0.85 * beat, { add: true });
    bits.filter((m) => m.d >= 0).forEach(bit);
  }

  /** gem `i`, `h` px tall, centred and turned; far ones (`d` < 0) sink into the violet air */
  private gem(p: Painter, i: number, x: number, y: number, h: number, rot: number, d: number) {
    const { w, h: gh } = gemSize(i);
    const k = h / gh;
    const c = Math.cos(rot) * k;
    const s = Math.sin(rot) * k;
    p.spriteM(gemKey(i), [c, s, -s, c, x - (c * w - s * gh) / 2, y - (s * w + c * gh) / 2], { lit: 0, fog: d < 0 ? -d * 0.35 : 0, fogColor: 0x7a4a7c });
  }

  /** stands in for the painted sky: night overhead, first light on the horizon */
  private sky(p: Painter, W: number, H: number, T: number) {
    const n = 110;
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1);
      const c = v < 0.45 ? mix(0x0a0a2a, 0x3a2262, v / 0.45) : v < 0.75 ? mix(0x3a2262, 0xc05a6a, (v - 0.45) / 0.3) : mix(0xc05a6a, 0xf0a868, (v - 0.75) / 0.25);
      p.rect(-W * 0.2, (H * 0.86 * i) / n, W * 1.4, (H * 0.86) / n + 1.5, c, 1);
    }
    for (let i = 0; i < 16; i++) {
      const y = H * (0.26 + ((i * 0.37) % 1) * 0.5);
      p.glow(((i * 0.29 + T * 0.004 * (1 + (i % 3))) % 1.4) * W - W * 0.2, y, W * 0.5, y > H * 0.55 ? 0xe88a6a : 0x6a4a9a, 0.2, { add: false, sy: 0.13 });
    }
    p.glow(W * 0.5, H * 0.84, W * 1.1, 0xffb060, 0.45, { sy: 0.4 });
  }

  private land(p: Painter, W: number, H: number, T: number) {
    for (let k = 0; k < 3; k++) {
      const c = [0x5a2f5c, 0x36204a, 0x170f2c][k];
      for (let i = 0; i < 17; i++) {
        const x = ((i - 1) / 14) * W + Math.sin(this.t * 0.13) * (k + 1) * 5;
        const y = H * (0.8 + k * 0.065) + Math.sin(i * 1.3 + k * 2) * H * 0.02 + Math.sin(i * 0.5 + k) * H * 0.025;
        p.glow(x, y + H * 0.1, H * 0.16, c, 1, { add: false, sy: 1 });
        p.glow(x, y + H * 0.13, H * 0.14, c, 1, { add: false });
      }
      p.rect(-W * 0.2, H * (0.93 + k * 0.03), W * 1.4, H * 0.1, c, 1);
      for (let i = 0; i < 4; i++) p.glow(((i * 0.4 + T * 0.01 * (k + 1)) % 1.5) * W - W * 0.2, H * (0.85 + k * 0.05), W * 0.4, 0xe8a088, 0.12, { sy: 0.2 });
    }
  }

  destroy() {
    if (this.gone) return;
    this.gone = true;
    this.box.remove();
  }
}
